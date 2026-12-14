---
title: "别靠 Prompt 管住 Agent:权限、沙箱,和两个真实的坑"
type: "tutorial"
date: "2026-12-14"
author: "Qingyu Ge"
tags: ["Claude Agent SDK", "沙箱", "权限控制", "MCP", "安全"]
category: "AI编程"
excerpt: "把「模型能做什么」交给权限和沙箱,而不是交给 Prompt 里的叮嘱。本文以 quick-template 的 Agent 模板为例,讲清默认最小权限、SDK 沙箱的三条边界、MCP 声明与授权的分离,再复盘两个真实故障:并行工具调用的写后读竞态,和被宿主环境变量改写的模型流量。"
published: true
id: "261214_agent_sandbox"
slug: "261214_agent_sandbox"
---

# 别靠 Prompt 管住 Agent:权限、沙箱,和两个真实的坑

## 1. 背景:模型的命令跑在谁的机器上

Agent 默认在本机执行工具:模型输出一条 shell 命令,代码就在当前环境跑。你在 Prompt 里写「不要删除文件」只是一句叮嘱——模型被诱导执行危险命令时,影响直接落在宿主机上。

[钩子文](/blog/260628_git_claude_hooks)讲过行为层的拦截:hooks 能看参数、能改参数、能阻断。但 hook 终究是进程内的约定,真正的硬边界要靠权限系统和 OS 沙箱——边界由内核强制,不靠模型自觉,也不靠你的拦截代码写没写对。

一句话定方向:

> 💡 能靠权限和沙箱解决的,不要靠 Prompt 约束模型。

本文以我开源的 [`quick-template`](https://github.com/gqy20/quick-template) 生成的 Python Agent 项目为例(代码里的 `your_package` 是生成时的包名占位),从默认权限姿态讲到 OS 沙箱,最后复盘两个我真实踩过的坑。

## 2. 默认最小权限:先关死,再按需放开

### 2.1 工具与权限是两件事

工具决定模型能做什么,权限决定模型做这件事时是否需要停下。两者独立配置:开工具不自动放开权限,放权限也不自动开工具。

模板生成项目的默认配置是这样的:

```yaml
tools: []                  # 不开放任何内置工具
allowed_tools: []
disallowed_tools: []
permission_mode: dontAsk   # 自动拒绝本应询问的调用
```

效果:Agent 能读文件、跑推理、给出结构化结果,但不能改文件、不能执行命令。需要写权限时按最小范围逐步放开——先加具体工具,再考虑调整 `permission_mode`:

```yaml
tools: claude_code         # 开放完整 Claude Code 工具集
allowed_tools: [Read, Grep, Edit]
disallowed_tools: [Bash]   # 黑名单优先:即使在白名单里也不放行
```

### 2.2 权限模式怎么选

| 值 | 行为 | 适用 |
|---|---|---|
| `dontAsk` | 自动拒绝本应询问的调用,无需批准的读取仍执行 | 无人值守的批处理 |
| `default` | 首次使用每个工具时询问 | 交互式开发 |
| `acceptEdits` | 自动接受工作目录内的文件编辑,其余仍询问 | 允许改代码的助手 |
| `plan` | 只读探索:读文件和运行只读命令,不改源码 | 只分析不动手 |
| `auto` | 不弹常规提示,后台分类器判断动作是否符合请求 | 可信环境里的自动化 |
| `bypassPermissions` | 跳过提示,但仍有任何模式都不自动批准的动作 | 仅在完全受控的容器内 |

默认 `dontAsk` 是刻意的:要么给最小工具集,要么显式放开,不靠兜底放宽。

### 2.3 允许列表、hooks、can_use_tool 的分工

三层拦截各管一段:

- **允许列表**管静态范围——「模型能碰哪些工具」。能用 `allowed_tools` 表达的就用它:静态、可审阅、不写代码。
- **hooks** 管单次调用——需要看参数才知道该不该放行时才写。比如把文件操作限制在工作目录内,`PreToolUse` 里 resolve 路径再决定 deny(完整事件契约见[钩子文](/blog/260628_git_claude_hooks)第 4 节)。
- **`can_use_tool`** 管人工审批——每次工具调用前回调,问人,或按策略自动决定:

```python
async def confirm(tool_name, tool_input, context):
    if tool_name == "Read":
        return {"behavior": "allow", "updated_input": tool_input}
    answer = input(f"允许 {tool_name}? [y/N] ").strip().lower()
    if answer == "y":
        return {"behavior": "allow", "updated_input": tool_input}
    return {"behavior": "deny", "message": "用户拒绝", "interrupt": True}
```

返回 `allow` 时可以顺手改写参数;`deny` 时模型收到拒绝原因;加 `interrupt: True` 则直接结束本回合。配合 `permission_mode: default` 使用,`dontAsk` 下不会走到这个回调。

> ⚠️ 服务端注意:回调是 async 的,但真实审批往往跨请求。要在回调里把待审请求存下来、等待外部决定(或直接返回 deny),不要把 HTTP 请求挂在那里等用户点按钮。

## 3. SDK 沙箱:三条必须知道的边界

Claude Agent SDK 的 `sandbox` 选项提供 OS 级隔离:macOS 用 Seatbelt,Linux / WSL2 用 [bubblewrap](https://github.com/containers/bubblewrap)。它约束 **shell 命令及其子进程**,边界由内核强制,命令运行期间一直生效。

```yaml
sandbox:
  enabled: true
  failIfUnavailable: true      # 依赖缺失时直接失败,不要静默降级
  allowUnsandboxedCommands: false
  network:
    allowedDomains: []         # 留空即禁止出网
```

三条边界,每条都容易想当然:

| 边界 | 含义 |
|---|---|
| 只管 shell 命令 | `Read` / `Edit` / `Write` / `WebFetch` 等内置工具**在沙箱外**,靠 `tools`、`allowed_tools`、`permission_mode` 管 |
| 默认读权限很宽 | 连 `~/.ssh`、`~/.aws/credentials` 都能读,需要按需收紧 |
| 失败会降级 | 缺依赖时默认**不沙箱直接跑**,所以 `failIfUnavailable: true` 不能省 |

Linux 需要 `bubblewrap` 与 `socat`;原生 Windows 不支持,用 WSL2。

结论:只要开放了 shell 工具,就开沙箱并设 `failIfUnavailable`;内置工具继续用允许列表收窄。两者互补,不是二选一。

### 3.1 需要更强隔离时:工具进独立沙箱进程

内置沙箱不够时(要把文件系统也隔离、或跨语言运行时),才考虑把工具执行放到独立沙箱进程里:

```
宿主                         沙箱
┌──────────────────┐         ┌──────────────────┐
│ 模型调用          │         │ 文件系统          │
│ Agent 循环        │──工具──▶│ 进程执行          │
│ 密钥              │  调用   │ 策略检查          │
└──────────────────┘         └──────────────────┘
```

关键点:**只有工具调用穿过边界**。模型请求、凭据、编排逻辑都留在宿主。收益直接对应三类风险:密钥不在沙箱,模型读不到;只有挂载进去的目录可见,蔓延不到其他项目;出网由沙箱策略决定,不继承宿主网络。

网络策略有个省心的组合:模型在宿主调用、工具在沙箱执行时,沙箱通常不需要出网——模型本身的网络由宿主负责,沙箱只需要跑命令、读写文件,`network: []` 留空即可。工具确实要访问 PyPI 或内部 API 时,单独声明目标主机和端口,不要整段放开。每多一条网络规则,就多一个模型可以触发外部副作用的入口。

## 4. MCP 与 Skills:声明不等于授权

### 4.1 MCP:连接和授权是两件事

`.mcp.json` 只声明连接,不代表工具可用:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/dir"]
    }
  }
}
```

连接建立后,工具是否可调用由 `allowed_tools` 决定:

```yaml
mcp_config: .mcp.json
strict_mcp_config: true              # 只读这份配置,不受用户全局 MCP 设置影响
tools: [Read, Grep]
allowed_tools: [mcp__filesystem__read_file]
```

只改 `.mcp.json` 就期待工具可用,是最常见的错误——声明不等于授权。

工具名还有两种形态,写错不会报错,只是工具悄悄不可用:

| 路径 | 授权名 |
|---|---|
| Claude Agent SDK | `mcp__<server>__<tool>` |
| LangGraph(经 Adapter,`tool_name_prefix: true`) | `<server>__<tool>` |

启用前先打印 Adapter 的 `client.get_tools()` 确认实际名称。LangGraph 侧的授权更严格:`mcp_allowed_tools` 默认 `[]`,此时根本不连接 MCP——两条 runtime 的差异详见 [LangGraph 文](/blog/261214_langgraph_runtime)。

### 4.2 Skill 是上下文能力,不是安全沙箱

Skills 放在 `.claude/skills/<name>/SKILL.md`,在配置里按精确名称启用(`skills: [code-review]`,默认 `[]` 明确禁用)。它能让模型看到更多项目知识,但**不限制模型能做什么**——工具权限仍由 `tools` 和 `permission_mode` 控制。

| | MCP | Skill |
|---|---|---|
| 提供什么 | 外部工具调用能力 | 项目知识与流程说明 |
| 运行位置 | 独立进程 / 远程服务 | 模型上下文内 |
| 需要授权 | 是,按工具名 | 否,按名称启用 |
| 典型用途 | 查数据库、调 API | 编码规范、审查清单、领域知识 |

判断很简单:要执行动作选 MCP,要补充知识选 Skill。

> ⚠️ 不要在 `SKILL.md` 里写 Secret。Skill 内容会进入模型上下文和日志。

## 5. 状态隔离:别把 `~/.claude` 带进任务

Claude Agent SDK 会在 `CLAUDE_CONFIG_DIR` 下保存会话状态。这个目录从哪来、运行后是否保留,由 `runtime_state.mode` 决定:

| 模式 | 状态目录 | 运行后 | 用途 |
|---|---|---|---|
| `ephemeral`(默认) | 临时目录 | 删除 | 单次任务,互不干扰 |
| `project` | `.agent-state/claude` | 保留 | 需要跨进程 resume 的重复会话 |
| `default` | 沿用用户 `~/.claude` | — | 明确要沿用登录态时 |

默认 `ephemeral` 意味着:两次运行不互相污染会话历史,不把用户全局的配置、Skill、MCP 带进任务,结束后不留残留——适合 CI 和批处理。代价是不能跨运行 resume。

`default` 模式在自己本机调试时方便,但 Agent 会读到你的全局设置和登录账号,在自动化或多人环境里结果不可复现。

两个目录别混:

- `.claude/`(`settings.json`、`skills/`)是**项目配置**,随仓库提交,所有使用者共享
- `.agent-state/` 是**运行时状态**,包含完整 transcript,进 `.gitignore`,不提交

同理,日志配置里的 `debug_file` 会记录完整上下文(含 Prompt 全文),默认保持 `null`,不得在生产开启。

## 6. 坑一:并行工具调用让「写后读」失败

这是我在沙箱链路上踩过的最难排查的一个。

模型可以在一轮里同时给出多个工具调用,LangGraph 会**并发执行**它们:

```python
# 模型一次返回两个调用
write_file(path="hello.py", content="print('hi')")
run_shell("python hello.py")  # ← 可能先执行
```

如果写操作是一次完整的往返(例如经由沙箱 exec 传输文件内容),而读操作只是短命令,读会先赢:

```
python hello.py
python: can't open file 'hello.py': [Errno 2] No such file or directory
```

**写其实成功了**,只是发生在读之后。这类错误难排查,因为报错指向「文件不存在」,而你去看时文件确实存在。

修复方式是把工具的底层执行串行化:

```python
from functools import wraps
from threading import Lock


def serialize(backend):
    """把后端的底层执行串行化,恢复写后读的顺序。"""
    lock = Lock()
    original = backend.exec

    @wraps(original)
    def locked(*args, **kwargs):
        with lock:
            return original(*args, **kwargs)

    backend.exec = locked
    return backend
```

要点:**锁要加在所有操作都会经过的那一层**。只在写路径加锁,读路径仍然可以插进来,问题不变。反过来,如果能证明模型不会在同批次里发写和读,这层锁可以不要——但通常证明不了。

代价是所有工具调用串行,失去并行收益。对「一次生成里工具调用只有几次」的场景可以接受;工具调用量大且相互独立时,按会话或按路径分段加锁。

## 7. 坑二:环境变量悄悄改写模型流量

第二个坑的症状更有迷惑性:API 返回 `401` 或「令牌已过期」,看起来像 key 失效,实际是**请求地址被改写了**。

宿主机上常有其他工具注入的模型配置。例如 Claude Code 会在 shell 里留下 `ANTHROPIC_BASE_URL` 和 `ANTHROPIC_AUTH_TOKEN`,指向它自己的网关。结果:你用 A 网关的 key,请求被发到 B 网关。

还有第二个陷阱叠加在上面:`ANTHROPIC_API_KEY` 和 `ANTHROPIC_AUTH_TOKEN` 都存在时,Anthropic SDK 会**同时发出两种认证头**。只校验 `Authorization` 的网关会拿 `AUTH_TOKEN` 判失败,即使 `API_KEY` 是有效的。

处理方式是在程序启动时显式加载配置并清理冲突:

```python
import os

from dotenv import load_dotenv


def load_environment() -> None:
    # 项目 .env 优先于宿主环境:显式声明 ANTHROPIC_BASE_URL 才能覆盖注入值
    load_dotenv(override=True)

    # 两种认证头同时存在时,网关可能拒掉合法的 API Key
    if os.environ.get("ANTHROPIC_API_KEY"):
        os.environ.pop("ANTHROPIC_AUTH_TOKEN", None)
```

两条都要写:`override=True` 解决「地址被改」,清掉 `AUTH_TOKEN` 解决「认证头冲突」。

注意 `override=True` 只覆盖 `.env` 里**存在**的变量。`.env` 没写 `ANTHROPIC_BASE_URL` 时,宿主值仍会生效——想去掉它,就在 `.env` 里显式写正确地址。

## 8. 什么时候值得上沙箱

沙箱不是免费的:多一个组件、多一套策略、调试链路变长,CI 通常也跑不了完整路径。按风险决定:

| 场景 | 建议 |
|---|---|
| 只做结构化抽取、不执行代码 | 不需要沙箱 |
| 执行模型生成的 shell 命令 | 需要 |
| 处理不可信输入(外部网页、用户文件) | 需要 |
| 只在受控数据上做只读分析 | 视情况,通常工具白名单即可 |

退一步的做法是**不给执行类工具**:只提供读文件、查数据库这类受限工具,把风险面压到最小。模板默认 `tools: []` 就是这个思路——能读能推理,不能执行。只有在确实需要「让模型写代码并运行」时,沙箱的复杂度才值得。

权限、沙箱、状态隔离,加上[钩子文](/blog/260628_git_claude_hooks)的行为拦截,四层各管一段。把它们叠起来,模型的「自觉」就不再是安全假设的一部分。

## 参考链接

- [`quick-template`](https://github.com/gqy20/quick-template) —— 本文示例配置与 `load_environment()` 的来源模板
- [Claude Agent SDK (Python)](https://github.com/anthropics/claude-agent-sdk-python) —— `sandbox`、`permission_mode`、`can_use_tool` 的实现
- [Claude Code sandboxing 文档](https://code.claude.com/docs/en/sandboxing) —— Seatbelt / bubblewrap 边界的官方说明
- [bubblewrap](https://github.com/containers/bubblewrap) —— Linux 侧沙箱依赖
- [Model Context Protocol](https://modelcontextprotocol.io) —— MCP 规范
- [从 git hooks 到 Claude Code hooks 的范式迁移](/blog/260628_git_claude_hooks) —— 行为层拦截,与本文的权限/沙箱层互补
- [LangGraph 编排 Agent 实战](/blog/261214_langgraph_runtime) —— 另一条 runtime 的工具授权与中断恢复