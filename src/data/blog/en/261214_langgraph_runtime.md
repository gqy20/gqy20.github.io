---
title: "Who Picks the Next Step? Orchestrating Agents with LangGraph"
type: "tutorial"
date: "2026-12-14"
author: "Qingyu Ge"
tags: ["LangGraph","StateGraph","Tool loops","Human approval","Engineering"]
category: "AI Coding"
excerpt: "How I choose between the Claude Agent SDK and LangGraph, then use a StateGraph, tool loop, two retry policies and interrupt/resume to build a workflow I can validate, audit and pause for approval."
published: true
id: "261214_langgraph_runtime"
slug: "261214_langgraph_runtime"
---

# Who Picks the Next Step? Orchestrating Agents with LangGraph

## 1. Choosing a runtime

All the projects in [my earlier article on SDK patterns](/en/blog/260629_agent_sdk_patterns/) use the Claude Agent SDK. I supply context and tools, and the model decides how to proceed. That arrangement makes it hard to insist that step three happen before step four or to pause at a particular step for someone to sign off.

In LangGraph I define the state, nodes and edges. The program specifies what each step does, which branch to take under each condition and where to stop.

| Capability | Claude Agent SDK | LangGraph |
|---|---|---|
| Typical task | Model picks tools to reach a goal | Program controls steps, branches and pauses |
| Built-in tools such as Read, Edit and Bash | Yes | Only what you supply |
| Skills and MCP | Native support | MCP via an adapter |
| Intercepting tool calls | Hooks | Code in a node |
| Human approval | `can_use_tool` callback | `interrupt()` and `resume()` |
| Resuming across processes | Keep the state directory and use SDK `resume` | Checkpoints with a choice of persistent backends |
| OS sandbox | `sandbox` option | Provide your own isolation |
| Control of steps and branches | Model decisions | Explicit StateGraph |

One limitation matters from the start. **The executors aren’t interchangeable.** The SDK executor doesn’t implement the model interface LangGraph expects, specifically `with_structured_output` and `bind_tools`. You can’t pass it directly as a model inside a node.

To combine them, have one LangGraph node run a complete SDK query and write the result back to state. The graph sees that query as a single opaque operation. It can’t inspect or control the SDK’s internal tool loop, retries or interrupts.

I’ll use a LangGraph project generated with [`quick-template`](https://github.com/gqy20/quick-template). The snippets use `your_package` as the package name placeholder. The four parts are StateGraph, the tool loop, two layers of retries and resuming after an interruption.

## 2. State, context and nodes in StateGraph

### 2.1 What goes where?

The three core pieces are **State**, the data you can checkpoint, **Context**, the dependencies excluded from checkpoints, and **nodes**, the functions that do the work.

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
| Included in checkpoints | Yes | No |
| Must be serializable | Yes | No |
| Typical contents | Messages, counters, intermediate results | Model, logger, schema |

My rule is to **put serializable data that must survive a restart in State, and dependencies in Context**. Putting a model instance in State will break checkpoint serialization.

### 2.2 Accumulating or replacing values

By default, fields returned by a node **replace** the previous values. To accumulate values, use `Annotated`.

```python
messages: Annotated[list[BaseMessage], add_messages]   # Append messages
validation_errors: Annotated[list[str], operator.add]  # Accumulate validation errors
```

Forgetting `Annotated` is an easy mistake to make. The graph silently overwrites a field you expected it to append to.

With `input_schema` and `output_schema`, the internal state can carry far more information than the external contract exposes. Callers see only the fields they need.

```python
builder = StateGraph(
    ReviewState,
    context_schema=ReviewContext,
    input_schema=ReviewInput,
    output_schema=ReviewOutput,
)
```

### 2.3 Nodes and conditional edges

In this example, each node is a regular function with the signature `(state, runtime) -> dict`. It returns the fields to update.

```python
def _prepare(state: ReviewState, runtime: Runtime[ReviewContext]) -> dict:
    return {"max_attempts": runtime.context.max_attempts, "status": "running"}
```

A routing function on a conditional edge returns a **node name**. It should only read State and Context and have no side effects.

```python
def _route_after_validation(state: ReviewState, runtime) -> str:
    if state.get("result") is not None:
        return "done"
    if state.get("attempts", 0) >= runtime.context.max_attempts:
        return "fail"
    return "repair"


builder.add_conditional_edges("validate", _route_after_validation)
```

The `checkpointer` supplied at compile time determines whether interrupted work can resume.

```python
checkpointer = InMemorySaver() if config.checkpoint == "memory" else False
graph = builder.compile(checkpointer=checkpointer, name="review-workflow")
```

With `checkpointer=False`, there’s nowhere to save state after `interrupt()`. An `InMemorySaver` lives only as long as its process. For recovery across processes, use a persistent backend such as `SqliteSaver` or `PostgresSaver`.

## 3. The tool loop, limits and audit logs

### 3.1 The loop

```
invoke_agent ─┬→ tools → record_tool_round → invoke_agent
              └→ invoke_model (no tool calls)
```

The model returns tool calls. The built-in `ToolNode` executes them, the graph increments the round counter and control returns to the model. Once the model stops requesting tools, the graph moves on to the final structured output. With no tools the path reduces to `prepare → invoke_model`.

Register a function with `@tool` and pass it in. **The code grants access**. This differs from the SDK’s runtime permission system with `permission_mode` and hooks. A shared configuration file won’t automatically constrain both paths. Section 2 of [the sandbox article](/en/blog/261214_agent_sandbox/) explains how I layer permissions.

MCP tools still require explicit authorization through `mcp_allowed_tools`. Its default value of `[]` prevents the connection entirely.

### 3.2 A hard cap on tool rounds

`max_tool_rounds` defaults to 4. Beyond that the graph enters the `tool_limit` node and fails. The cap prevents infinite loops. Hitting it suggests either a problem with the task design or a model repeating unproductive actions. Continuing would spend more resources on the same problem.

Before raising the limit, ask why the task needs so many rounds. Common causes include tools that each do too little and prompts that leave the goal unclear.

### 3.3 Logging argument names

For every call I log `tool_name`, `tool_call_id`, the **names** of the arguments, elapsed time and the exception type. I omit argument values and result payloads, which may contain user data, file paths or secrets. The `tool_call_id` lets me correlate records when debugging.

I use `ToolNode(handle_tool_errors=False)` to propagate exceptions to the node policy. With `True`, a tool failure becomes a piece of text the model has to interpret. I prefer failures to surface explicitly by default.

> ⚠️ LangGraph traces contain node inputs and outputs. They are separate from the project’s JSONL logs. Use `TracePolicy(process_inputs=omit_payload, process_outputs=omit_payload)` to replace trace payloads with placeholders. Both channels need redaction.

## 4. Structured output and two retry policies

### 4.1 Repairing invalid output

Both runtimes require a result that conforms to a Pydantic model. They don’t fall back to free text. Section 5 of [the SDK patterns article](/en/blog/260629_agent_sdk_patterns/) covers schema design. The paths differ after a validation failure.

- The SDK path raises `AgentOutputError` immediately.
- In LangGraph, a failed `validate` step routes to `repair`. The next attempt includes the validation errors. After `max_attempts`, the workflow ends with `status: failed`.

### 4.2 The retry budgets multiply

| Setting | Handles | Trigger |
|---|---|---|
| `provider_retry_attempts` | Network and provider errors | Exception |
| `max_attempts` | Schema mismatches | Validation failure without an exception |

```python
builder.add_node(
    "invoke_model",
    _invoke_model,
    retry_policy=RetryPolicy(max_attempts=config.provider_retry_attempts),
    timeout=TimeoutPolicy(run_timeout=config.model_timeout_seconds),
)
```

When the policies nest, the maximum number of calls is the **product** of their limits. Bound both budgets to keep them from amplifying each other.

### 4.3 Running the real graph with a fake model

A LangGraph model only needs to implement the `StructuredModel` protocol used here. Pass a fake model to exercise the entire graph offline, including routing, validation and repair.

```python
class FakeStructuredModel:
    def bind_tools(self, tools):
        return self

    async def ainvoke(self, messages, **kwargs):
        return CodeReviewOutput(score=8, issues=[], overall="Approved")


runtime = LangGraphReviewRuntime(model=FakeStructuredModel(), tools=[])
```

The SDK’s `structured_query` calls the network directly. For unit tests of its output model, I test Pydantic validation on its own. An advantage of an explicit graph is that the boundaries make test doubles straightforward.

## 5. Pausing for human approval and resuming

### 5.1 Interrupting inside a tool

`interrupt()` pauses a running graph for outside input. That’s how you can ask for approval or request confirmation before a consequential action.

```python
from langgraph.types import interrupt


@tool
def delete_files(pattern: str) -> str:
    """Delete matching files after human approval."""
    approved = interrupt({"action": "delete", "pattern": pattern})
    if not approved:
        return "Canceled by user"
    ...
```

The graph passes the interrupt payload to its caller and pauses. Upon resumption, the supplied value becomes the return value of `interrupt()`. This requires the checkpointer from section 2.3. With `checkpoint: none`, `resume()` raises an error.

### 5.2 Using a stable thread ID

When interrupted, the template’s `run()` raises `LangGraphInterruptError`. After an external decision, call `resume()`.

```python
try:
    result = await runtime.run(prompt, CodeReviewOutput, thread_id="job-42")
except LangGraphInterruptError as error:
    print(f"Thread {error.thread_id} is awaiting approval")
    for item in error.interrupts:
        print(item)
    # Resume after approval arrives
    result = await runtime.resume("job-42", True, CodeReviewOutput)
```

Omitting `thread_id` makes the template use that run’s `run_id`, which won’t give a later run the same handle. **Pass a stable `thread_id`, such as the task ID, to any workflow that needs human input.** Give concurrent tasks separate IDs. Each thread owns a checkpoint, and sharing an ID can mix their states.

### 5.3 Four common mistakes

- Omitting `thread_id` leaves you without a stable handle for resuming.
- Expecting recovery with `checkpoint: none` leads to an immediate error.
- Calling `resume()` after a restart fails if the state was only in `InMemorySaver`. Use persistent storage.
- Logging the interrupt payload can expose business data. Log only `thread_id`, `run_id` and the number of interrupts.

## 6. The cost of explicit orchestration

LangGraph makes the model’s workflow visible. Steps become nodes, routing functions choose branches, interrupts pause the graph and checkpoints let it resume. You gain control, auditability and offline tests. You also have to write and maintain that structure.

I come back to the table in section 1. If the task works by supplying context and asking for a result, I stay with the SDK. If the order of steps, conditional branches or human sign-off matter, I use StateGraph. I can wrap an SDK query in a node when I need both, as long as I’m comfortable treating that query as a black box.

## References

- [LangGraph documentation](https://langchain-ai.github.io/langgraph/) covers StateGraph, ToolNode and interrupt.
- [`quick-template`](https://github.com/gqy20/quick-template) contains the ReviewState, fake model and resume examples used here.
- [Claude Agent SDK for Python](https://github.com/anthropics/claude-agent-sdk-python) is the other runtime in the comparison.
- [Nine Claude Agent SDK patterns from fourteen projects](/en/blog/260629_agent_sdk_patterns/) introduces the SDK designs this article builds on.
- [Agent permissions and sandboxes](/en/blog/261214_agent_sandbox/) goes deeper into tool authorization and redaction.
