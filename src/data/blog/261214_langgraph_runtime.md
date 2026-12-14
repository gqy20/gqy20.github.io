---
title: "模型选工具,还是代码定步骤?——LangGraph 编排 Agent 实战"
type: "tutorial"
date: "2026-12-14"
author: "Qingyu Ge"
tags: ["LangGraph", "StateGraph", "工具循环", "人工审批", "工程实践"]
category: "AI编程"
excerpt: "Claude Agent SDK 把步骤交给模型,LangGraph 把步骤握在代码手里。本文讲清两种 runtime 怎么选,再用 StateGraph、工具循环、两层重试和 interrupt/resume 四件事,搭一个可校验、可审计、可人工审批的 Agent 工作流。"
published: true
id: "261214_langgraph_runtime"
slug: "261214_langgraph_runtime"
---

# 模型选工具,还是代码定步骤?——LangGraph 编排 Agent 实战

## 1. 两种 runtime 怎么选

[上一篇 SDK 模式文](/blog/260629_agent_sdk_patterns)里的项目都走 Claude Agent SDK:给上下文、给工具,步骤交给模型自己决定。这条路的另一面是:你无法规定「第三步必须先于第四步」,也无法在某一步停下来等人签字。

LangGraph 走相反的路:你定义 State、节点和边,程序显式控制每一步做什么、什么条件走哪条分支、在哪里暂停。两条 runtime 的能力对比:

| 能力 | Claude Agent SDK | LangGraph |
|---|---|---|
| 适用任务 | 模型选择工具来完成任务 | 程序显式控制步骤、分支和暂停点 |
| 内置工具(Read/Edit/Bash 等) | ✅ | ❌ 只有你传入的 |
| Skills / MCP | ✅ 原生 | MCP 经 Adapter |
| 工具调用拦截 | ✅ hooks | ✅ 节点内代码 |
| 人工审批 | ✅ `can_use_tool` 回调 | ✅ `interrupt()` / `resume()` |
| 跨进程恢复 | ⚠️ 保留状态目录 + SDK `resume` | ✅ checkpoint(可换持久实现) |
| OS 级沙箱 | ✅ `sandbox` 选项 | ❌ 需自行隔离 |
| 步骤与分支控制 | ❌ 交给模型 | ✅ 显式 StateGraph |

有一条硬边界要先说清:**两条 runtime 不可互换**。SDK 的执行器没有实现 LangGraph 要求的模型协议(`with_structured_output` 与 `bind_tools`),不能当作节点里的模型使用。需要组合时,可以在 LangGraph 的某个节点内发起一次完整的 SDK 查询,把返回值写回 State——代价是这次调用对图是黑盒,工具循环、重试和中断都在 SDK 内部,LangGraph 看不到也控制不了。

本文以 [`quick-template`](https://github.com/gqy20/quick-template) 生成的 LangGraph 项目为例(代码里的 `your_package` 是包名占位),讲四件事:StateGraph、工具循环、两层重试、中断恢复。

## 2. StateGraph:State、Context 与节点

### 2.1 三个类型各管什么

LangGraph 的核心概念是三个东西:**State**(可 checkpoint 的数据)、**Context**(不进 checkpoint 的依赖)、**节点**(函数)。

```python
class ReviewState(TypedDict, total=False):
    messages: Annotated[list[BaseMessage], add_messages]
    attempts: int
    result: dict[str, Any] | None
    validation_errors: Annotated[list[str], operator.add]
    status: Literal["pending", "running", "valid", "failed"]


@dataclass(frozen=True)
class ReviewContext:
    model: StructuredModel
    output_model: type
    events: AgentEventLogger
```

| | State | Context |
|---|---|---|
| 会进 checkpoint | 是 | 否 |
| 需要可序列化 | 是 | 否 |
| 典型内容 | 消息、计数、中间结果 | model、logger、Schema |

判据:**能序列化且需要恢复的放 State,其余放 Context**。把 model 放进 State 会让 checkpoint 序列化失败——它不是数据。

### 2.2 累加 vs 覆盖

默认节点返回的字段**覆盖**原值。需要累加时用 `Annotated`:

```python
messages: Annotated[list[BaseMessage], add_messages]   # 追加消息
validation_errors: Annotated[list[str], operator.add]  # 追加错误
```

忘了 `Annotated`,期望追加的字段会被悄悄覆盖——这是 StateGraph 最常见的低级错误。

`input_schema` / `output_schema` 可以让内部 State 比外部契约大很多,调用方只看到该看的字段:

```python
builder = StateGraph(
    ReviewState,
    context_schema=ReviewContext,
    input_schema=ReviewInput,
    output_schema=ReviewOutput,
)
```

### 2.3 节点与条件边

节点是普通函数,签名固定 `(state, runtime) -> dict`,返回要更新的字段:

```python
def _prepare(state: ReviewState, runtime: Runtime[ReviewContext]) -> dict:
    return {"max_attempts": runtime.context.max_attempts, "status": "running"}
```

条件边的路由函数返回**节点名**,不是边名;只能读 State 和 Context,不能有副作用:

```python
def _route_after_validation(state: ReviewState, runtime) -> str:
    if state.get("result") is not None:
        return "done"
    if state.get("attempts", 0) >= runtime.context.max_attempts:
        return "fail"
    return "repair"


builder.add_conditional_edges("validate", _route_after_validation)
```

编译时的 `checkpointer` 决定中断能不能恢复:

```python
checkpointer = InMemorySaver() if config.checkpoint == "memory" else False
graph = builder.compile(checkpointer=checkpointer, name="review-workflow")
```

`checkpointer=False` 时状态无处保存,`interrupt()` 后恢复不了。`InMemorySaver` 只在进程内存里,进程重启就没了——跨进程恢复要换 `SqliteSaver`、`PostgresSaver` 等持久实现。

## 3. 工具循环:轮次上限与审计

### 3.1 循环结构

```
invoke_agent ─┬→ tools → record_tool_round → invoke_agent
              └→ invoke_model(无工具调用时)
```

模型返回工具调用 → 原生 `ToolNode` 执行 → 累计轮次 → 回到模型;模型不再调工具时进入最终结构化输出。没有工具时图退化为 `prepare → invoke_model`。

工具用 `@tool` 装饰器注册,传进去就能用——**代码即授权**。这是与 SDK 侧最大的差别:SDK 的工具走运行时权限系统(`permission_mode`、hooks),LangGraph 的工具授权发生在代码本身,不要指望一份配置同时约束两条路径(权限分层详见[沙箱文](/blog/261214_agent_sandbox)第 2 节)。MCP 工具则仍要 `mcp_allowed_tools` 显式授权,默认 `[]` 时根本不连接。

### 3.2 轮次上限是硬闸门,不是重试

`max_tool_rounds`(默认 4)限制工具循环次数,超出后进 `tool_limit` 节点并失败。这不是异常重试,是防死循环的硬上限——达到上限说明任务设计有问题或模型在无效循环,应该失败而不是继续消耗。

调高上限前先问:为什么需要这么多轮?通常是工具粒度太细,或 Prompt 没说清目标。

### 3.3 审计:记键名,不记值

每次工具调用记录 `tool_name`、`tool_call_id`、参数的**键名**、耗时和异常类型;参数**值**和结果**内容**不记——它们可能含用户数据、路径、密钥。排障需要时通过 `tool_call_id` 关联其他日志。

错误处理用 `ToolNode(handle_tool_errors=False)`:工具异常向上传播,由节点策略处理。设 `True` 时异常会转成文本返回给模型、由模型消化——默认让失败明确暴露,而不是让模型猜测错误。

> ⚠️ LangGraph 自己的 trace 会记录节点输入输出,和项目 JSONL 日志是两套东西。用 `TracePolicy(process_inputs=omit_payload, process_outputs=omit_payload)` 把 trace 内容也换成占位符——两边都要脱敏。

## 4. 结构化输出与两层重试

### 4.1 校验失败走 repair,不是异常

两条 runtime 都要求模型返回符合 Pydantic 模型的结果,不符合就抛错,不降级成自由文本(Schema 设计见 [SDK 模式文](/blog/260629_agent_sdk_patterns)第 5 节)。差别在失败之后:

- SDK 路径:直接抛 `AgentOutputError`
- LangGraph 路径:`validate` 节点校验失败 → 进 `repair` 节点,带上校验错误重试,最多 `max_attempts` 次,仍失败则 `status: failed`

### 4.2 两层重试语义不同,叠加是乘积

| 配置 | 管什么 | 触发条件 |
|---|---|---|
| `provider_retry_attempts` | 网络/供应商错误 | 抛异常 |
| `max_attempts` | 输出不符合 Schema | 校验失败,不抛异常 |

```python
builder.add_node(
    "invoke_model",
    _invoke_model,
    retry_policy=RetryPolicy(max_attempts=config.provider_retry_attempts),
    timeout=TimeoutPolicy(run_timeout=config.model_timeout_seconds),
)
```

两层重试叠加时,实际调用次数是**乘积**。控制住两层,别让它们互相放大。

### 4.3 离线测试:假模型走真图

LangGraph 侧的模型只需实现 `StructuredModel` 协议,可以传假的做离线测试——整张图(路由、校验、修复)都能不联网跑:

```python
class FakeStructuredModel:
    def bind_tools(self, tools):
        return self

    async def ainvoke(self, messages, **kwargs):
        return CodeReviewOutput(score=8, issues=[], overall="通过")


runtime = LangGraphReviewRuntime(model=FakeStructuredModel(), tools=[])
```

SDK 侧的 `structured_query` 直接打网络,不适合单测;测输出模型时只测 Pydantic 校验本身。这是 LangGraph 显式结构的一个附带收益:边界清楚,所以好替身。

## 5. 中断与恢复:人工审批的地基

### 5.1 在工具里 interrupt

`interrupt()` 让图在中途暂停等待外部输入——人工审批、确认危险操作都建立在这上面:

```python
from langgraph.types import interrupt


@tool
def delete_files(pattern: str) -> str:
    """删除匹配的文件,需要人工确认。"""
    approved = interrupt({"action": "delete", "pattern": pattern})
    if not approved:
        return "用户取消"
    ...
```

`interrupt()` 抛出的值传回图的调用方,图暂停;恢复时传入的值成为 `interrupt()` 的返回值。前提是 checkpointer 开着(第 2.3 节),`checkpoint: none` 时 `resume()` 直接抛错。

### 5.2 thread_id 是恢复的钥匙

`run()` 遇到中断抛 `LangGraphInterruptError`,外部确认后 `resume()`:

```python
try:
    result = await runtime.run(prompt, CodeReviewOutput, thread_id="job-42")
except LangGraphInterruptError as error:
    print(f"线程 {error.thread_id} 等待确认")
    for item in error.interrupts:
        print(item)
    # 外部确认后再 resume
    result = await runtime.resume("job-42", True, CodeReviewOutput)
```

`thread_id` 不传时用当次 `run_id`,中断后无法再次定位。**需要人工介入的流程必须显式传稳定的 `thread_id`**(如任务 ID)。并发任务用不同 `thread_id`——每个线程有独立的 checkpoint,复用会让状态互相污染。

### 5.3 容易踩的四个坑

- 不传 `thread_id`:中断后拿不到恢复句柄
- `checkpoint: none` 却期待恢复:直接报错
- 进程重启后 `resume()`:`InMemorySaver` 已清空,需要持久 checkpointer
- 把中断携带的值写进日志:可能含业务数据。日志只记 `thread_id`、`run_id` 和中断数量

## 6. 总结:显式编排的成本

LangGraph 把 SDK 藏在模型决策里的东西全部摊开:步骤是节点、分支是路由函数、暂停是 interrupt、恢复是 checkpoint。摊开的收益是可控、可审计、可离线测试;成本是这些结构都要你自己写、自己维护。

选择标准回到第 1 节那张表:任务能靠「给上下文要结果」完成,留在 SDK;需要规定步骤顺序、条件分支或人工签字,才值得上 StateGraph。两者组合时,把 SDK 查询包进节点——但记住那次调用对图是黑盒。

## 参考链接

- [LangGraph 文档](https://langchain-ai.github.io/langgraph/) —— StateGraph、ToolNode、interrupt 的官方参考
- [`quick-template`](https://github.com/gqy20/quick-template) —— 本文 ReviewState / 假模型 / resume 示例的来源模板
- [Claude Agent SDK (Python)](https://github.com/anthropics/claude-agent-sdk-python) —— 对照的另一条 runtime
- [我用 Claude Agent SDK 搭了 14 个项目,总结出 9 个反复出现的模式](/blog/260629_agent_sdk_patterns) —— SDK 侧的设计模式,本文的前置阅读
- [别靠 Prompt 管住 Agent:权限、沙箱,和两个真实的坑](/blog/261214_agent_sandbox) —— 工具授权分层与脱敏的展开