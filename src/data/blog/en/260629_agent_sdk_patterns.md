---
id: "260629_agent_sdk_patterns"
title: "Nine Claude Agent SDK Patterns from Fourteen Projects"
type: "survey"
date: "2026-06-29"
updated: "2026-06-29"
author: "Qingyu Ge"
category: "AI Coding"
tags: ["Claude Agent SDK","Agents","Architecture","Engineering","Observability"]
excerpt: "Over two years, I kept rebuilding the same core across fourteen agent projects, from biotools_agent, zotero_cli, cc-insights and manim-agent to TrumanWorld, werewolf and IssueLab. Here are nine engineering patterns that recur across languages and frameworks. Three I wish I’d known about from day one are using the schema as the prompt, building an event bus and tracing requests with spans."
published: true
slug: "260629_agent_sdk_patterns"
fullContent: true
---

# Nine Claude Agent SDK Patterns from Fourteen Projects

> What does it take to go from a single SDK call to an agent system that runs reliably? Here’s my checklist of nine engineering patterns I kept reimplementing across projects, languages and frameworks.

## 1. Why I’m skipping the SDK walkthrough

Open the official Claude Agent SDK documentation and you’ll find full method signatures, parameter descriptions and a few working examples. You follow one of those examples, finish your first project, commit it, deploy it and watch it run. Then you start your second project and realize you’ve copied 60% of the code from the first.

Here’s what that looked like for me from 2024 to 2026.

- **`biotools_agent`.** I followed the SDK docs and had my first agent running in about three days.
- **`zotero_cli`.** I wanted a CLI an AI agent could call directly. That took another three days, two of which I spent rebuilding the LLM abstraction layer from `biotools_agent`.
- **`cc-insights`.** I wanted to analyze my Claude Code history. I spent another two days rewriting the same event system.
- **`manim-agent`.** This time I was building an end-to-end video generator. I copied the event store from `cc-insights` and added a schema for the output.

By project fourteen, a multi-agent Werewolf game called `werewolf-agents`, I’d stopped asking “Which SDK API should I use for this project?” I’d open my starter repository, copy the nine core files and adapt the application logic. A week was enough to learn the SDK’s API. It took two years to see what stayed the same from project to project.

There are plenty of Claude Agent SDK tutorials online. What I couldn’t find was a list of **the pitfalls that keep cropping up across projects**. Here’s mine.

---

## 2. Why I usually reach for the Claude Agent SDK

I tried several approaches across those fourteen projects.

- `bx-claim-demo` used **LangGraph** for a tightly ordered auto insurance claims workflow.
- `gene-family-agent` used **Agno** for multi-agent agricultural analysis.
- For `TrumanWorld`, `werewolf`, `mind` and `IssueLab`, I built my own multi-agent orchestration layer with `asyncio` and a custom message bus.
- The other nine projects used the **Claude Agent SDK**.

I picked the SDK for how well it fit most of my projects. Which framework was the most powerful overall mattered less to me.

> 💡 **Why the SDK became my default**
>
> 1. **Declarative definitions.** A dataclass like `AgentDef(description, prompt, tools, model)` describes the agent. At startup I call `to_dict()` and pass the result to the SDK. In LangGraph I start with a graph, and in Agno with a Team.
> 2. **A full tool ecosystem.** The SDK shares its roots with Claude Code and treats MCP as a first-class feature. A function with an `@tool` decorator is enough to define a tool without dealing with the protocol.
> 3. **Lifecycle hooks.** Of the frameworks I’ve tried, the SDK’s `PreToolUse` and `PostToolUse` are the cleanest way to intercept the tool lifecycle. Section 4 of [my article on hooks](/en/blog/260628_git_claude_hooks/) explains the shift.
> 4. **Access to the full message stream.** `StreamEvent` exposes `thinking`, `tool_use`, `tool_result` and `text` as structured data. That’s what feeds the event bus in pattern 6.

LangGraph is a better fit for tightly controlled workflows or complex state machines. I’d choose Agno if I already had a multi-agent team template I could reuse. When the goal is to get an agent to carry out a task, I usually find the Claude Agent SDK the shortest route.

Six of the nine patterns below work across frameworks, including LangGraph and Agno. I’ll point out where the other three rely on features specific to the Claude Agent SDK — `output_format` in pattern 3, `StreamEvent` in pattern 6 and the SDK’s built-in trace ID in pattern 7.

---

## 3. Pattern 1 — Keep SDK imports behind an LLM abstraction layer

Every agent project I’ve wanted to rewrite halfway through had the same problem. The application called the SDK directly, with imports like `import anthropic`, `import openai` and `from claude_agent_sdk import query, ClaudeAgentOptions` scattered throughout.

What does that cost you?

- **Testability.** When business logic is tightly coupled to the SDK, you have to mock the SDK in unit tests. The cost adds up fast.
- **Switching providers.** A move from Claude to Qwen, Ollama or a local model becomes a project-wide search and replace.
- **Observability.** It’s hard to collect errors, retries and token usage when every module makes its own calls.

I put an LLM abstraction layer on top of the SDK. Here’s `AIAnalyzer` from `biotools_agent`, in `ai_analyzer_adapter.py`.

```python
# biotools_agent/src/ai_analyzer_adapter.py
class AIAnalyzer:
    """Shared AI analysis interface backed by a Claude Code SDK agent."""

    def __init__(self, config_override: dict = None):
        self.config_override = config_override or {}
        self.analyzer = AgentAIAnalyzer(self.config_override)

    def analyze_repository_content(self, repo_path: Path, repo_info, authors):
        # Callers use the same method for SDK and HTTP backends
        return anyio.run(
            self.analyzer.analyze_repository_content, repo_path, repo_info, authors
        )
```

Only `AgentAIAnalyzer` knows about the SDK. The other twelve modules use `AIAnalyzer`. I can substitute a stub in tests, use the SDK in production and change models in one line.

> ⚠️ How easy an agent is to maintain depends heavily on the cost of replacing the model or the SDK. Skimp on this layer and you’ll pay twice as much later for everything from configuration to events and tracing.

### 3.1 The smallest useful contract

Whatever language I’m working in, I expect the LLM abstraction layer to handle at least five requests.

| Request | Interface |
|---|---|
| Complete a prompt | `complete(prompt, **opts) -> str` |
| Stream tokens | `stream(prompt) -> Iterator[Token]` |
| Match an output schema exactly | `complete_with_schema(prompt, schema) -> Model` |
| Report cost and token usage | Return a `UsageReport` |
| Retry after an error or a rate limit | Handle retries inside the adapter so callers don’t have to |

Five requests, five methods. It sounds simple, but that’s essentially what both the `llm_client` module in `manim-agent` and the backend layer in `zotero_cli` implement.

### 3.2 Where do SDK decorators fit?

> 🔥 **A common misconception**
> If `@claude_tool` already registers the tool, why do I still need an LLM abstraction layer?

You need both. The decorator tells the SDK how to find the tool. The abstraction layer keeps application logic independent of the SDK.

Here’s how I typically organize those layers.

```
Application (analyze_repo, render_video, query_literature)
        ↓ calls
LLM interface (AIAnalyzer, CompletionService) ← What application code sees
        ↓ calls
SDK adapters (ClaudeSDKAdapter, OpenAIAdapter) ← Only these import SDKs
        ↓ calls
Claude Agent SDK / OpenAI SDK / local model
```

**After five projects, I made this a rule in code review. If an application module imports and calls the SDK directly, I block the change.**

---

## 4. Pattern 2 — Make JSON a first-class part of the CLI’s I/O contract

`zotero_cli` is the most demanding CLI I’ve built. It serves two audiences with opposite I/O preferences. I type commands at the terminal, and an AI agent like Claude Code runs those same commands automatically.

| User | Preferred input | Preferred output |
|---|---|---|
| **Human** | Natural language and fuzzy search terms | Tables, color and progress bars |
| **AI agent** | Structured fields with a strict schema | Plain JSON or YAML |

Maintaining two implementations would be painful. If I optimized only for people, the agent would have to write thirty lines of code just to strip out ANSI color codes.

I start with structured data and add a presentation layer for people. Here’s the `find` command in `zotero_cli`.

```go
// zotero_cli/internal/cli/parse_args_find.go
type findParsedArgs struct {
    Opts          backend.FindOptions
    JSONOutput    bool      // ←--json
    Snippet       bool      // ←--snippet
    QueryProvided bool
}

func parseFindArgs(args []string) (findParsedArgs, error) {
    for i := 0; i < len(args); i++ {
        switch args[i] {
        case "--json":
            jsonOutput = true
        case "--snippet":
            snippet = true
        // ... application-specific arguments
        }
    }
}
```

Every command has a `--json` switch. By default, it prints a table with colors. With `--json`, it writes only structured data.

```bash
# For a person at the terminal
$ zot find "CRISPR" --fulltext
┌─────┬──────────────────────┬────────┬──────┐
│ Key │ Title                │ Year   │ Cite │
├─────┼──────────────────────┼────────┼──────┤
│ A1B │ CRISPR-Cas9 in 2024  │ 2024   │ 142  │
└─────┴──────────────────────┴────────┴──────┘

# For an agent
$ zot find "CRISPR" --fulltext --json
[
  {"key":"A1B","title":"CRISPR-Cas9 in 2024","year":2024,"citations":142}
]
```

> 💡 Define the machine-readable contract first, then decide how to display it to a person.

### 4.1 Why this matters for Claude Agent SDK projects

When Claude Code, Codex or Cursor runs a CLI, its stdout becomes model input. Sending a table with ANSI codes introduces three problems.

1. Unless you strip the codes with something like `strip-ansi`, token use can triple.
2. The model spends extra effort reconstructing the table, and accuracy suffers.
3. Table formatting often corrupts the JSON. You think the schema is strict, but one branch of the code ignores `--json`.

A consistently implemented `--json` mode handles all three. It’s the first item in the AI agent integration section of the `zotero_cli` README.

### 4.2 Expanding on demand with `--snippet` and `--fulltext`

Another useful option is to let the agent ask for more detail only after it has seen a small result.

```bash
# 1. Return titles and keys so the agent can pick what to read
$ zot find "CRISPR" --json --snippet
[{"key":"A1B","title":"CRISPR-Cas9...","snippet":"gene editing..."}]

# 2. Fetch the full text for the selected key
$ zot show A1B --json --fulltext
{"key":"A1B","title":"...","fulltext":"...30 KB..."}
```

Together these two calls use far fewer tokens than retrieving the full text of everything up front. It’s the agent equivalent of pagination, something you rarely see in a traditional CLI.

### 4.3 How skill documentation complements the contract

`zotero_cli` puts its skill documentation under `.claude/skills/`, where Claude Code discovers it automatically. It tells Claude Code which commands support `--json` and which support `--fulltext`. Together, the CLI contract and the skill metadata give an agent everything it needs to use the CLI. I’ll cover skills in a separate article.

---

## 5. Pattern 3 — Turn the schema into the prompt

One idea worth borrowing from `manim-agent` is to give Pydantic’s `Field(description=)` two jobs.

### 5.1 Maintaining the prompt and schema separately

Most projects I’ve seen define structured output like this.

```python
# Prompt
SYSTEM_PROMPT = """
Analyze this repository and return JSON in the following format.
{
  "build_spec": {
    "mode": "Short mode label, e.g. proof-walkthrough",
    "learning_goal": "Learning objective in one sentence",
    "beats": [
      {
        "id": "e.g. beat_001_intro",
        "title": "Human-readable section title",
        "narration_intent": "...",
        "target_duration_seconds": number
      }
    ]
  }
}
"""

# Validation
def validate_output(raw_json: str) -> dict:
    return json.loads(raw_json)  # Relies entirely on the prompt
```

**Renaming `beats` to `sections` means editing four things** — the prompt, schema, documentation and unit tests. Miss any one of those places and the system breaks.

### 5.2 How `Field(description=)` does double duty in manim-agent

Here’s `manim-agent/src/manim_agent/schemas/phase1_planning.py`.

```python
class BuildSpecBeat(BaseModel):
    id: str = Field(description="Stable beat identifier such as beat_001_intro.")
    title: str = Field(description="Human-readable beat title.")
    visual_goal: str = Field(description="Primary visual outcome for this beat.")
    narration_intent: str = Field(description="Short narration intent aligned to this beat only.")
    target_duration_seconds: float = Field(
        ge=0,
        description="Target beat duration in seconds.",
    )
    required_elements: list[str] = Field(
        default_factory=list,
        description="Visual elements that must be present for this beat.",
    )
```

Look at each `Field(description=...)` line. One description serves two readers.

1. Developers see it as **field documentation in Pydantic**.
2. The LLM sees it as **the field description in the JSON Schema** sent to the SDK.

How does that work? The Claude Agent SDK’s `output_format` parameter accepts a Pydantic model directly. Here’s a comment from `schemas/__init__.py`.

> *“The installed claude_agent_sdk expects the schema at the top-level”*

Once you define a Pydantic model and pass it to the SDK, the SDK does two things.

1. It converts the model to JSON Schema and uses that schema to constrain the LLM’s output.
2. It validates the output with Pydantic and retries automatically if validation fails.

**The prompt is generated automatically from the schema.** That’s what I mean by “the schema is the prompt.”

### 5.3 Make every phase’s schema discoverable

The five phases in `manim-agent` each have their own output schema. A `PhaseSchemaRegistry` keeps track of them.

```python
# manim-agent/src/manim_agent/schemas/__init__.py
class PhaseSchemaRegistry:
    _SCHEMAS: dict[str, type[Phase1PlanningOutput | Phase2ScriptDraftOutput | ...]]

    @classmethod
    def output_format_schema(cls, phase: str) -> dict:
        """Get the JSON schema to pass to the SDK for this phase."""
        model = cls.get_model(phase)
        return model.model_json_schema()

    @classmethod
    def get_model(cls, phase: str):
        return cls._SCHEMAS[phase]
```

Application code can look up any phase’s schema without knowing which file defines it. I use that same schema in four places.

- Pass it to the SDK as `output_format`.
- Validate results at runtime in the dispatcher.
- Check the returned JSON in the browser with Ajv.
- Run regression tests in CI.

> 💡 **One schema serves as the single source of truth for the SDK, frontend, CI, documentation and unit tests.**

### 5.4 How reusing the SDK schema can cut frontend code in half

I’ve used this workflow on three projects.

1. Define `BuildSpec` in Pydantic on the backend, including `beats: list[BuildSpecBeat]`.
2. Generate standard JSON Schema with `BuildSpec.model_json_schema()`.
3. Generate TypeScript `.d.ts` definitions with `json-schema-to-typescript`.
4. Use Ajv in the frontend to validate JSON from the API at runtime.

**Before**, I wrote the TypeScript interface on the frontend and the Pydantic model and prompt on the backend by hand. Every change meant keeping three copies in sync.
**Now** I edit one Pydantic model on the backend and all three update automatically.

A comment in the `manim-agent` dispatcher sums up the job.

> *Consume the Claude Agent SDK message stream, extract structured information and emit live logs.*

The SDK’s `StreamEvent` contains blocks such as `ToolUseBlock`, `TextBlock` and `ThinkingBlock`. The dispatcher parses the content into strongly typed objects using the current phase’s schema. With `Field(description=)`, that step takes no extra work.

### 5.5 Portability

The Claude Agent SDK supports this pattern directly through `output_format`. In LangGraph and Agno I use a small adapter to convert Pydantic definitions into the provider’s schema format. That’s typically about thirty lines of code, written once.

> 🎯 Maintaining the prompt and the output schema in two places is an antipattern. Whatever SDK you use, give them a single source.

---

## 6. Pattern 4 — Design tools for single responsibility, idempotence and reversibility

Six months after launching `biotools_agent`, I’d reorganized its tools three times. I got the first two attempts wrong. The third design stuck.

### 6.1 One responsibility per tool

My first version gave the agent broad tools. A single `analyze_repo` call returned project metadata, a code quality score, security scan results and performance characteristics. Later I wanted to run just the security scan, but I couldn’t change the function without breaking the four callers that depended on it.

When I refactored `biotools_agent`, I switched from grouping tools by use case to splitting them by the fields they return.

```python
# My original design gave one tool too many jobs
@tool
def analyze_repo(url: str) -> dict:
    """Return all analyses for a project."""
    return {"meta": ..., "quality": ..., "security": ..., "perf": ...}

# Split the work into focused tools
@tool
def get_repo_metadata(url: str) -> RepoMetadata: ...
@tool
def run_security_scan(url: str) -> SecurityReport: ...
@tool
def run_quality_analysis(url: str) -> QualityReport: ...
```

Why split them up? The less information the agent has to sift through, the more accurately it can decide whether to look into security next. Give the LLM an object with a dozen or more fields and it often forgets a field exists. Give it three fields and it reads all three every time.

> 💡 If a tool’s docstring contains “and,” “as well as” or “or,” it probably violates the single responsibility principle.

### 6.2 Idempotence under repeated calls

Long-running agents repeat operations after network timeouts, lost context or manual retries. Here’s the first design of the `add-tag` tool in `zotero_cli`.

```bash
# First version of zot add-tag --items K1 --tag "to-read"
# Run it twice. Duplicate tag, unique constraint violation or agent error?
```

The fix was to give tags **set semantics**. An existing tag doesn’t need another entry.

```go
// zotero_cli/internal/backend/tags.go (pseudocode)
func AddTag(items []string, tag string) error {
    for _, item := range items {
        // INSERT ... ON CONFLICT DO NOTHING makes retries safe
        _, err := db.Exec(`
            INSERT INTO item_tags (item_key, tag) VALUES (?, ?)
            ON CONFLICT DO NOTHING
        `, item, tag)
        if err != nil { return err }
    }
    return nil
}
```

One call and ten calls now give the same result. You don’t have to worry about the agent getting a loop wrong or adding retries.

> ⚠️ **My idempotence checklist**
> - Reads are naturally idempotent.
> - Writes need a mechanism like `ON CONFLICT`, `WHERE NOT EXISTS` or a version check.
> - If a tool has external side effects like sending email, charging a card or calling an external API, I only expose it to the agent if I can make it idempotent.

### 6.3 Disable deletes by default and use optimistic locking for updates

This last principle matters most. It’s also a new rule for APIs that agents call.

The traditional rule of thumb for APIs was to expose all four CRUD operations. With an LLM as the caller, `DELETE` becomes a ticking time bomb. The model may decide a record should be removed and call `DELETE` without knowing that seven foreign keys refer to it.

In `zotero_cli`, I split operations into three tiers.

- **Reads** such as `find`, `show` and `export` are unrestricted.
- **Incremental writes** such as `add-tag` and `update` require optimistic locking with a version number.
- **Destructive operations** such as `delete`, `remove-tag` and `move` are **off by default**. They require an explicit `--allow-destructive`.

```bash
# Denied by default
$ zot remove-tag --items K1 --tag "old"
✗ Denied. Deletion requires the --allow-destructive flag.
  This prevents accidental deletion by an agent.

# Opt in and confirm the warning
$ zot remove-tag --items K1 --tag "old" --allow-destructive
⚠ This action cannot be undone. Continue? [y/N] y
✓ done
```

Here’s how optimistic locking works with a version number.

```python
# Pseudocode
def update_item(key: str, fields: dict, expected_version: int) -> Result:
    """Reject the update if version != expected_version to avoid overwriting concurrent edits."""
    affected = db.execute("""
        UPDATE items SET version = version + 1, fields = ?
        WHERE key = ? AND version = ?
    """, fields, key, expected_version)

    if affected == 0:
        return Result(success=False, error="version_conflict, reread the item")
    return Result(success=True, new_version=expected_version + 1)
```

**When the agent receives a `version_conflict`, it should read the current record again and retry.** Blindly overwriting it would lose someone else’s work.

> ⚠️ **Before exposing a write, I ask three questions.** Can I undo a mistaken call? Can I spot an accidental loop? Can I detect two agents overwriting the same record? If any answer is no, I keep the tool out of the agent’s reach.

---

## 7. Pattern 5 — Orchestrate agents with fan-out and pipelines

After my fifth project I started building multi-agent systems such as `TrumanWorld`, `werewolf`, `IssueLab` and `mind`. All of them combine or adapt two basic structures.

### 7.1 Parallel fan-out with a coordinating agent

In `TrumanWorld`, each AI resident thinks and acts independently. A coordinator periodically surveys the town and collects its state.

```python
# TrumanWorld example (pseudocode)
async def tick(self):
    # 1. Broadcast the current world state to all agents
    world_state = await self.get_world_state()

    # 2. Ask all agents to decide in parallel
    decisions = await asyncio.gather(*[
        agent.observe_and_decide(world_state)
        for agent in self.agents
    ])

    # 3. Resolve conflicts and apply the decisions
    for agent, decision in zip(self.agents, decisions):
        if self.arbiter.allows(decision):
            await self.world.apply(agent, decision)
```

**How fan-out works**

- Each agent thinks independently, without calling the others.
- The primary agent arbitrates, deciding which actions to carry out.
- This works well when you want several perspectives on the same input.
- Adding an agent takes a one-line change to the list passed to `gather`.

**The Claude Agent SDK equivalent** is the `Task` tool. The primary agent uses it to delegate subtasks to subagents.

### 7.2 Sequential pipelines where each phase feeds the next

The five-phase pipeline in `manim-agent` runs in sequence — planning (phase 1) → writing code (phase 2) → reviewing the render (phase 3) → writing narration (phase 3.5) → text-to-speech (phase 4) → assembling the final video (phase 5).

```python
# Example from manim-agent
async def run_pipeline(self, user_input: str) -> Video:
    spec = await self.phase1_planning(user_input)         # → BuildSpec
    code = await self.phase2_implementation(spec)          # → RenderedSegments
    review = await self.phase3_render_review(code)         # → FrameAnalysis
    narration = await self.phase3_5_narration(spec, review)
    audio = await self.phase4_tts(narration)               # → AudioFiles
    return await self.phase5_mux([code, audio])            # → FinalVideo
```

**How a pipeline works**

- Order is strict. Each step consumes the output of the one before it.
- Each step has its own schema, managed by the `PhaseSchemaRegistry` from pattern 3.
- This works well when you can break a process down into independently testable steps.
- You can run any step in isolation by mocking the output of the previous step.

**The Claude Agent SDK equivalent** is a sequence of `query()` calls. Each uses the previous `ResultMessage` as context.

### 7.3 How much do the tasks depend on each other?

| Dimension | Fan-out | Pipeline |
|---|---|---|
| **Task independence** | High. Each agent works independently. | Low. Steps must run in order. |
| **Parallelism** | High, with an N-fold speedup | One step at a time, no parallelism |
| **State management** | Simple. Each agent has its own state. | Complex. You have to track intermediate outputs. |
| **Debugging** | Easy. Run any agent on its own. | Moderate. Replay the upstream steps. |
| **Good fit** | Simulations, reviews, parallel attempts | Production workflows and ETL |
| **Examples** | TrumanWorld, werewolf | manim-agent, gearbox |

**Combining the two is common.** Phase 3 of `manim-agent` fans out to agents that judge aesthetics, technical correctness and legibility at the same time. Their results become a single `FrameAnalysis`. It’s a classic combination of an outer pipeline and an inner fan-out.

### 7.4 Lightweight delegation inside the SDK

If you have no need for a full simulation like `TrumanWorld` and just want one agent to delegate a subtask to another, the Claude Agent SDK’s `Task` tool is the lightest option.

```python
# Delegation in the SDK (pseudocode)
@tool
async def delegate_research(topic: str) -> str:
    """Delegate a research task to a subagent."""
    async for msg in query(
        prompt=f"Research recent work on {topic} and report 3 key findings",
        options=ClaudeAgentOptions(model="haiku")  # Use a cheaper model for the subagent
    ):
        if isinstance(msg, ResultMessage):
            return msg.result
```

**The primary agent decides when to delegate, a subagent works independently and the primary agent receives the result.** That covers the multi-agent needs of 80% of projects without `asyncio.gather` or a message bus.

---

## 8. Pattern 6 — Start with the event bus, then build features

In the second week after launching `manim-agent`, I added a `LogViewer` component to the frontend to show what the agent was doing in real time. Then I saw how many kinds of data came through the SDK’s `StreamEvent` objects — `thinking`, `tool_use`, `tool_result`, `text`, `error` and more. Forwarding all of them directly to the frontend would mean a long chain of `if/else` branches. Changing a single event type would require changes on both the frontend and the backend.

I spent three days redesigning the event system.

### 8.1 Nine event types in one `EventType` enum, with a payload model for each

```python
# manim-agent/src/manim_agent/pipeline_events.py
class EventType(str, Enum):
    LOG = "log"               # Plain text for older clients
    STATUS = "status"           # Task status changed
    ERROR = "error"             # An error occurred
    TOOL_START = "tool_start"     # Tool call started
    TOOL_RESULT = "tool_result"   # Tool call finished
    THINKING = "thinking"         # Reasoning block
    PROGRESS = "progress"         # Tokens, turns and elapsed time
    TRACE_SPAN = "trace_span"     # Span opened or closed
    PHASE_BOUNDARY = "phase_boundary"  # Start or end of a phase
```

I deliberately kept the enumeration small. With too few entries, unrelated events get lumped together under `LOG`. With too many, your hands cramp up writing all the `case` branches in the frontend’s `switch` statement.

Each type has a dedicated Pydantic payload model.

```python
class ToolStartPayload(BaseModel):
    tool_use_id: str
    name: str                              # Write / Bash / Edit / Read ...
    input_summary: dict[str, Any]

class ToolResultPayload(BaseModel):
    tool_use_id: str                       # Matches the tool_start event
    name: str = ""
    is_error: bool = False
    content: Optional[str] = None
    duration_ms: Optional[int] = None      # Elapsed time in milliseconds
    error_type: Optional[str] = None       # ← execution / permission / timeout / interrupt

class ProgressPayload(BaseModel):
    turn: int
    total_tokens: int
    tool_uses: int
    elapsed_ms: int
    estimated_cost_cny: Optional[float]    # Estimated cost in CNY
    # ... other token and cost fields
```

A shared `PipelineEvent` envelope carries every event through the same path.

```python
class PipelineEvent(BaseModel):
    event_id: str
    type: EventType
    timestamp_ms: int
    task_id: str                           # Keep events from different tasks separate
    phase: Optional[str] = None
    payload: dict[str, Any]                # Serialized payload for this event type
```

> 💡 **Use a closed enum for event types and a `dict[str, Any]` for payloads.** You get type safety and flexibility. The enum catches misspelled types, and you can add payload fields without changing it.

### 8.2 An append-only JSONL `EventStore`

A long task can outlive the browser session. If events exist only in memory, a refresh or disconnect can lose the history. The `EventStore` in `manim-agent` appends each event to `{task_id}.jsonl`.

```python
# manim-agent/src/manim_agent/event_store.py
class EventStore:
    def __init__(self, store_dir: str | Path = "events"):
        self._store_dir = Path(store_dir)
        self._store_dir.mkdir(parents=True, exist_ok=True)
        self._counts: dict[str, int] = {}
        self._lock = threading.Lock()

    def append(self, task_id: str, event: PipelineEvent) -> None:
        path = self._store_dir / f"{task_id}.jsonl"
        serialized = event.model_dump_json(by_alias=True)
        with self._lock:
            with open(path, "a", encoding="utf-8") as f:
                f.write(serialized + "\n")
            self._counts[task_id] = self._counts.get(task_id, 0) + 1
```

**Why did I choose JSONL over SQLite?**

- **Append-only writes** always take O(1) time and need no transaction.
- **One event per line** makes tools like `grep "TOOL_RESULT" events/abc.jsonl | wc -l` useful.
- **Cross-language support** comes for free. Any language can read JSONL, while SQLite needs a driver.
- **Tailing** works naturally. A server can follow the file with `tail -f` and feed the `LogViewer` through SSE or long polling.

After using the approach on three projects, I adopted it across my agent work. The event file became a much cleaner record of what happened than the SDK transcript.

### 8.3 Translating the SDK stream in a dispatcher

The last key component is the dispatcher. It consumes the SDK’s `StreamEvent` objects, converts them to `PipelineEvent` instances and sends them to the `EventStore` and the SSE stream.

```python
# manim-agent/src/manim_agent/dispatcher.py
from claude_agent_sdk import (
    AssistantMessage, StreamEvent, TextBlock,
    ThinkingBlock, ToolUseBlock, ToolResultBlock,
)

async def dispatch_message(self, msg: Message, task_id: str):
    if isinstance(msg, AssistantMessage):
        for block in msg.content:
            if isinstance(block, TextBlock):
                await self.emit(task_id, EventType.LOG, {"text": block.text})
            elif isinstance(block, ThinkingBlock):
                await self.emit(task_id, EventType.THINKING, {
                    "thinking": block.thinking,
                    "preview": block.thinking[:100] + "...",
                })
            elif isinstance(block, ToolUseBlock):
                await self.emit(task_id, EventType.TOOL_START, {
                    "tool_use_id": block.id,
                    "name": block.name,
                    "input_summary": self._summarize(block.input),
                })
            elif isinstance(block, ToolResultBlock):
                await self.emit(task_id, EventType.TOOL_RESULT, {
                    "tool_use_id": block.tool_use_id,
                    "content": self._truncate(block.content, max=2000),
                    "is_error": block.is_error,
                })
```

**Only the dispatcher imports SDK message types.** That keeps the protocol separate from the application’s events.

> 🎯 **SDK upgrades leave the application logic intact.** What if the message format changes when I upgrade from 0.x to 1.0? I edit one file, the dispatcher. I don’t have to change a single character in the application modules.

### 8.4 What the Claude Agent SDK contributes

For me, a key advantage of the Claude Agent SDK over LangGraph and Agno is that `StreamEvent` gives me structured `thinking`, `tool_use`, `tool_result` and `text` data. With other frameworks, I either got just the final result, with no way to see the steps along the way, or had to install an extra tracing library. The SDK protocol, dispatcher, nine event types and JSONL storage give me observability out of the box.

---

## 9. Pattern 7 — Trace requests with OpenTelemetry-style spans

Pattern 6 gives me a detailed view of what the agent is doing. Pattern 7 lets me zoom out to see which steps belong to the same request and how the calls fit together.

### 9.1 Why I needed traces

Each of the five phases in `manim-agent` makes ten or more tool calls. When a user asks where a video job got stuck, the event stream may simply end at `TOOL_START: Write`. Was that phase 2 or phase 3? Did the plan go wrong in phase 1? The event alone can’t tell me where the problem started.

I added an OpenTelemetry-style trace and span model.

```python
# manim-agent/src/manim_agent/pipeline_trace.py
@dataclass
class TraceSpan:
    trace_id: str                          # Unique across the entire task
    span_id: str = ""
    parent_span_id: Optional[str] = None   # Links a span to its parent
    name: str = ""
    phase: Optional[str] = None
    start_ms: int
    end_ms: Optional[int] = None
    status: SpanStatus = SpanStatus.OK      # ok / error / cancelled
    tags: dict[str, Any] = field(default_factory=dict)
```

**Key design choices**

- A `trace_id` is a UUID4 unique to the task.
- A `span_id` uniquely identifies a span of time. A `parent_span_id` links nested spans into a tree.
- The system computes `start_ms`, `end_ms` and `duration_ms` automatically.
- `tags` holds open-ended metadata such as `{"phase": "phase1_planning", "model": "sonnet"}`.

### 9.2 Keeping tracing out of the application logic with `span_context()`

I got tired of calling `span.close()` by hand, so I wrote a context manager called `span_context()` for `manim-agent`.

```python
# Example
with span_context(trace_id=trace_id, name="phase1_planning", phase="phase1") as span:
    spec = await self.phase1_planning(user_input)
    span.set_tag("beat_count", len(spec.build_spec.beats))
# Exiting the block closes the span and emits TRACE_SPAN
```

**Under the hood**, a `ContextVar` keeps track of the current span. Each coroutine or async task can safely manage its own context without sharing a global variable.

```python
# pipeline_trace.py
_current_span: contextvars.ContextVar[Optional[TraceSpan]] = ContextVar(
    "current_span", default=None
)

@contextlib.contextmanager
def span_context(trace_id: str, name: str, **tags):
    parent = _current_span.get()
    parent_id = parent.span_id if parent else None

    span = TraceSpan(
        trace_id=trace_id,
        parent_span_id=parent_id,
        name=name,
        tags=tags,
    )
    token = _current_span.set(span)
    try:
        yield span
    except Exception as e:
        span.close(status=SpanStatus.ERROR)
        span.set_tag("error", str(e))
        raise
    finally:
        if span.end_ms is None:
            span.close()
        _current_span.reset(token)
        emit_event(span)  # Forward to the EventStore
```

**Nesting the context managers automatically builds a tree of parent and child spans.**

```python
with span_context(trace_id=trace, name="phase3_render_review", phase="phase3") as outer:
    with span_context(trace_id=trace, name="aesthetic_check") as inner1:
        ...  # inner1.parent_span_id == outer.span_id
    with span_context(trace_id=trace, name="technical_check") as inner2:
        ...  # inner2.parent_span_id == outer.span_id
```

### 9.3 The same tree on the backend and the frontend

`EventStore` saves the trace data. On the frontend, `LogViewer` can render it as a collapsible tree.

```
▼ phase1_planning (1.2s, ok)
  ├─ get_repo_metadata (0.3s, ok)
  ├─ ai_analysis (0.8s, ok)
  └─ commit_spec (0.1s, ok)
▼ phase2_implementation (45.6s, ok)
  ├─ write_code (12.3s, ok)
  ├─ render_segment_1 (8.4s, ok)
  └─ render_segment_2 (9.1s, ok)
▶ phase3_render_review (in progress)
```

**“Where did my job get stuck?”** The tree tells you where to look. The first two phases finished successfully. Phase 3 is still running, so expand it to see what’s happening inside.

### 9.4 How tracing fits with the hooks in my previous article

This tracing model complements the `PreToolUse` and `PostToolUse` hooks I covered in [my article on hooks](/en/blog/260628_git_claude_hooks/).

- **Hooks** let you intercept and change what the SDK does.
- **Traces** let you observe what the SDK does.

In `manim-agent`, the hook layer in `hooks.py` imports `PreToolUseHookSpecificOutput` and related types from `claude_agent_sdk.types`. When a hook catches a dangerous command, it tells the SDK to deny the call and emits a `TRACE_SPAN` event with `status=ERROR, tags={"reason": "dangerous_command"}`. Few frameworks I’ve used make it this easy to connect hooks and tracing.

---

## 10. Pattern 8 — External configuration and an environment matrix

After my seventh project, I started using the same three layers of configuration across all my agent projects.

### 10.1 Three layers of configuration

```python
# biotools_agent/src/config.py
class AppConfig:
    # Layer 1. Defaults in code
    DEFAULT_MODEL = "sonnet"
    DEFAULT_MAX_TOKENS = 4096
    DEFAULT_TIMEOUT_S = 120

    # Layer 2. The env.example template for developers
    # ANTHROPIC_API_KEY=
    # MODELSCOPE_API_KEY=
    # SUPABASE_URL=
    # SUPABASE_ANON_KEY=

    # Layer 3. Local values in .env, kept out of Git
```

**Why three layers?**

- The defaults in the first layer let a new developer clone the repository and run the code right away.
- The template in the second layer spells out what needs configuring so newcomers don’t miss anything.
- The third layer keeps the actual values separate and out of Git.

### 10.2 Three runtime environments

The same `biotools_agent` code runs in three environments, with a few differences in behavior.

| Environment | Trigger | Output | Model | Notes |
|---|---|---|---|---|
| **Local development** | `biotools-agent analyze <url>` | Local HTML, Markdown or JSON files | `sonnet` | Prints progress in real time |
| **GitHub Actions** | `workflow_dispatch` | Uploads workflow artifacts | `haiku` | Keeps costs down on batch runs |
| **CI tests** | `npm test` / `pytest` | Unit tests only, no LLM calls | — | Mocks `AIAnalyzer` |

**The entry point** selects the configuration to use.

```python
# biotools_agent/src/main.py
def analyze(repo_url: str, ..., env_file: Optional[str] = None):
    if env_file:
        config = ConfigManager(env_file)
    else:
        config = config_manager
    # ... run the rest of the workflow with config
```

**The GitHub Actions workflow** (`biotools-analysis.yml`) supplies the values through environment variables.

```yaml
- name: Run analysis
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
    MODELSCOPE_API_KEY: ${{ secrets.MODELSCOPE_API_KEY }}
    SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
  run: |
    biotools-agent analyze ${{ inputs.repo_url }} --output ./report
```

**The unit tests** replace the analyzer with a mock.

```python
# tests/test_github_analyzer.py
def test_github_analyzer(monkeypatch):
    # Mock AIAnalyzer to avoid a live model call
    monkeypatch.setattr(ai_analyzer_adapter, "AIAnalyzer", MockAnalyzer)
    ...
```

**After five projects**, I made the settings for all three environments part of my starter template. That way, each new project has them set up in its first week.

### 10.3 Keep configuration with the code and values in the environment

> 💡 Commit `.env.example` alongside the code and always keep `.env` out of Git. Make differences in models, timeouts and batch sizes explicit in the configuration. Scattering them across `if` branches makes them hard to track.

---

## 11. Pattern 9 — Build a feedback loop so agents can improve themselves

**The first eight patterns help a single project run reliably. The ninth creates a positive feedback loop across projects.**

### 11.1 The idea behind gearbox

I built `gearbox` in early 2025 around a simple loop. A GitHub issue or pull request gives the agent a task → the agent runs it → the run produces data and feedback → we use both to improve the agent → the agent runs again.

**Successful pull requests, failed reviews and user feedback all become training data for the agent that produced the work.** I think that data flywheel is one of the less obvious advantages of AI coding tools like Cognition’s Devin, Claude Code and Codex. The strength of the model is only part of what makes them hard to match.

### 11.2 How I put the loop to work in my projects

You don’t need the full flywheel for every project. Here’s a simpler version that works in any of them.

**Step 1 — Keep a record**

- `cc-insights` captures **usage data** by recording every Claude Code tool call for cost and quality analysis.
- `biotools_agent` retains **domain data** by saving the results of every analysis in Supabase.
- The `EventStore` in `manim-agent` keeps **a record of the entire process** by saving every pipeline event.

**Step 2 — Analyze the data**

- The output of `cc-insights` is itself an analysis report.
- In `biotools_agent`, I can spot weaknesses in the model by asking which kinds of projects it analyzes poorly.
- In `manim-agent`, I can find engineering bottlenecks by checking which phase times out most often.

**Step 3 — Feed the findings back into the agent**

- Update the prompt. In `biotools_agent`, I used feedback to refine the prompt for `BIOTOOLS_ANALYZER_AGENT`.
- Update the tools. Early versions of `zotero_cli` didn’t have `find --fulltext`. I added it after seeing how people used the CLI.

**Step 4 — Repeat**

- The agent processes new data → the run leaves a fresh record → we analyze it → the findings feed back into the agent → the agent improves.

### 11.3 The smallest feedback loop that works

When you start a project, put two things in place on day one.

1. **Generate an event log for every agent run**, as in pattern 6.
2. **Set aside an hour each week to read the logs** and look for patterns.

> ⚠️ Many agent projects stall because the developers never look at the data from their agents’ runs. If you don’t know what happens during a run, you have no basis for improving it.

---

## 12. Five principles

I’ll close out the nine patterns with five principles I learned the hard way across fourteen projects.

1. **Make every agent decision observable.** Which tool did it call? What arguments did it pass? Did it give up or keep going? Those answers need to be visible outside the LLM’s context.
2. **Make every write reversible or auditable.** If you can’t undo it, keep an audit log of who did what, when and why.
3. **Keep the toolset small and focused.** Every tool you add takes up more of the model’s context.
4. **Keep configuration files in sync with the code.** In my experience, the quickest way to break an agent project is to change the code and leave its configuration behind.
5. **Treat people and agents as separate consumers.** Give people the default output and agents `--json`.

I’ve broken all five principles across multiple projects and paid dearly for it. If you remember just one, make it the first. You can’t improve what you can’t observe.

---

## 13. Getting started with my minimal project layout

If you’re building an agent from scratch, here’s the smallest working layout I’ve distilled from fourteen projects. Each of the nine patterns maps to one or two files.

```
my-agent-project/
├── src/
│   ├── llm/                  # Pattern 1. Model abstraction
│   │   ├── adapter.py         #   The only place that imports the SDK
│   │   └── __init__.py        #   A single public interface
│   ├── tools/                 # Pattern 4. Tool design
│   │   └── *.py               #   One file per tool
│   ├── schemas/               # Pattern 3. Structured output
│   │   ├── __init__.py        #   SchemaRegistry for lookups
│   │   └── phase1_output.py   #   Field(description=) for both readers
│   ├── events/                # Pattern 6. Event bus
│   │   ├── event_types.py     #   EventType enum and payload models
│   │   ├── event_store.py     #   Append-only JSONL
│   │   └── dispatcher.py      #   SDK messages → application events
│   ├── trace/                 # Pattern 7. Traces and spans
│   │   └── span.py            #   span_context() and ContextVar
│   ├── pipeline/              # Pattern 5. Multi-agent orchestration
│   │   └── orchestrator.py    #   Fan-out and pipelines
│   ├── cli/                   # Pattern 2. JSON-first CLI
│   │   └── main.py            #   Every command supports --json
│   └── config.py              # Pattern 8. Configuration
├── .env.example               #   Three layers of configuration
├── tests/
│   └── test_*.py              #   Mock the model layer to test the app
└── README.md
```

That works out to about 1,500–2,000 lines of code.

### What to build first

Start with `llm/adapter.py` and get “Hello, world” working with a single `claude_agent_sdk.query()` call. Then add events (`event_types` and `event_store`), schemas (`Field(description=)` and `output_format`), tracing (`span_context()`), a CLI (`--json`) and your first tool, in that order. Save multi-stage or multi-agent orchestration for last. Log events from day one. After two weeks, start reading the logs for ideas on what to improve, as in pattern 9.

---

## References

**The fourteen agent projects covered in this article**

| Project | Patterns | What it does |
|---|---|---|
| [`biotools_agent`](https://github.com/gqy20/biotools_agent) | 1, 3, 4, 8 | Analyzes bioinformatics repositories in depth using a declarative agent and an LLM abstraction layer |
| [`zotero_cli`](https://github.com/gqy20/zotero_cli) | 2 | A Zotero CLI designed for AI agents, with first-class `--json` support and automatic skill discovery |
| [`manim-agent`](https://github.com/gqy20/manim-agent) | 3, 6, 7, 5 | Generates videos end to end with a five-phase pipeline, an `EventStore` and a `TraceSpan` model |
| [`cc-insights`](https://github.com/gqy20/cc-insights) | 6, 7 | Helps diagnose problems with Claude Code usage through event stream analysis and a local dashboard |
| [`TrumanWorld`](https://github.com/gqy20/TrumanWorld) | 5 | Simulates a town of AI residents using multi-agent fan-out |
| [`werewolf`](https://github.com/gqy20/werewolf) | 5 | Runs a Werewolf game with Claude Code as the game master, coordinating multiple instances |
| `werewolf-agents` | 5 | A multi-agent implementation of Werewolf in TypeScript |
| [`IssueLab`](https://github.com/gqy20/IssueLab) | 5 | Connects agents for research discussions on GitHub Issues |
| [`mind`](https://github.com/gqy20/mind) | 5 | Lets AI agents collaborate on new ideas |
| [`gearbox`](https://github.com/gqy20/gearbox) | 9 | Automates work on GitHub repositories with a feedback loop |
| `bx-claim-demo` | Framework comparison in §2 | Processes auto insurance claims with LangGraph and FastAPI |
| `gene-family-agent` | Framework comparison in §2 | Analyzes gene families for agricultural research using Agno |
| [`cc_plugins`](https://github.com/gqy20/cc_plugins) | Hooks | A collection of Claude Code plugins, including the hooks from pattern 6 |
| [`Skills_demo`](https://github.com/gqy20/Skills_demo) | §2 | Demonstrates Claude Code Skills |

**Related reading and external references**

- [The shift from Git hooks to Claude Code hooks](/en/blog/260628_git_claude_hooks/) provides background on the hooks in patterns 6 and 7.
- [A 2026 survey of open-source RAG systems for knowledge bases](/en/blog/260627_rag_kb_survey/) explains how I chose a solution. Eight of the fourteen projects use RAG.
- [The official Claude Agent SDK documentation](https://docs.claude.com/en/api/agent-sdk/overview) is the authoritative reference for the API.
- [OpenTelemetry traces and spans](https://opentelemetry.io/docs/concepts/signals/traces/) informed the design of pattern 7.
- [Pydantic’s `Field`](https://docs.pydantic.dev/latest/concepts/fields/) lets a single definition serve as both a prompt and a schema in pattern 3.
- [The site’s RSS / Atom feed](/en/rss.xml) lets you subscribe to updates.
