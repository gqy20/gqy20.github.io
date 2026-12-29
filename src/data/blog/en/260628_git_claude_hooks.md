---
title: "Where Do Hooks Belong When AI Writes Code? From Git Hooks to Claude Code Hooks"
type: "tutorial"
date: "2026-06-28"
updated: "2026-06-28"
author: "Qingyu Ge"
tags: ["Claude Code","Git Hooks","Agent","Observability","Engineering practices"]
category: "AI Coding"
excerpt: "Git hooks run your code at key points in the version control lifecycle. Claude Code hooks do the same for an AI agent. I’ll explain how Git hooks work, why AI coding needs hooks of its own and how I added application performance monitoring to Claude Code by collecting events with AI_PAD and visualizing them in cc-insights."
coverImage: "/blog/260628_git_claude_hooks.jpg"
published: true
id: "260628_git_claude_hooks"
slug: "260628_git_claude_hooks"
---

# Where Do Hooks Belong When AI Writes Code? From Git Hooks to Claude Code Hooks

## 1. Two interruptions in a developer’s day

Picture an ordinary day at work.

You type `git commit -m "fix bug"` in your terminal and hit Enter. You’re expecting a commit hash. Up pops a wall of red text. The `pre-commit` framework has caught some unformatted code, a stray `print` statement you used for debugging and a commit message that breaks the project’s rules. You grumble as you fix each issue. Finally, the commit goes through.

Half an hour later, you open Claude Code and ask it to “clear out the test database.” It goes straight for the `Bash` tool. Just as it’s about to run `rm -rf`, the `PreToolUse` hook you configured in `settings.json` spots the dangerous command, returns `deny` and sends Claude the reason. Claude tries again with a safer approach.

**In each case, a hook stepped in.**

Look past the different tools and you’ll see the same mechanism at work.

> 💡 A hook is an interface with an event-driven contract. At a defined point in its lifecycle, a system briefly hands control to your code so you can intercept an action, change it or simply observe it. Git hooks run at points in the version control lifecycle, such as commits, pushes and merges. Claude Code hooks run at points in an AI agent’s lifecycle, such as tool calls, session starts and ends, and user input.

You can keep an eye on a careful developer as they write code. It’s much harder to supervise a fast, autonomous agent that occasionally gets things spectacularly wrong with complete confidence. You need a way to enforce human decisions at specific points as it works. I’ll start with how Git hooks work, show how the idea carries over to AI coding and walk through the hooks I use to add application performance monitoring (APM) to Claude Code. All the scripts and configurations in this article come from my open-source projects.

---

## 2. How Git hooks fit into the version control lifecycle

### 2.1 What are Git hooks?

The [official documentation](https://git-scm.com/docs/githooks) gives a simple definition. Git hooks are executable scripts in a hooks directory that Git runs at specific points during an operation. That’s it.

The default directory is `$GIT_DIR/hooks/`, usually `.git/hooks/` in your project. You’ll typically find a bunch of `.sample` files there. These are examples that ship with Git. Remove the suffix and make a script executable to use it. You can also point Git elsewhere with `git config core.hooksPath`. That setting underpins the modern frameworks we’ll look at later.

A Git hook can receive three kinds of input.

- **Command-line arguments.** For example, `commit-msg` receives the path to the temporary file containing the commit message.
- **Standard input (stdin).** For example, `pre-push` reads the list of refs to push from stdin.
- **Environment variables.** Git exports `GIT_DIR`, `GIT_WORK_TREE` and other variables so the hook can run Git commands itself.

How does a hook stop you? It uses its exit code.

> ⚠️ **The exit code contract** is simple for most `pre-` hooks. A nonzero exit status aborts the current Git operation. If `pre-commit` exits with status 1, Git won’t create the commit. If `pre-push` exits with status 1, Git cancels the push.

The one escape hatch is `--no-verify`. Add it to `git commit`, `git merge` or `git push` to bypass the corresponding hooks. It’s shorthand for “I know what I’m doing. Let me through.”

### 2.2 Client-side hooks at a glance

Git has two kinds of hooks, **client-side** and **server-side**. Client-side hooks run in your local repository. Here are the ones you’ll use most often.

| Hook | When it runs | Can it block the operation? | Typical uses |
|------|---------|---------|---------|
| `pre-commit` | At the start of `git commit`, before Git asks for a commit message | ✅ A nonzero exit blocks the commit | Lint code, format files, scan for secrets |
| `prepare-commit-msg` | After Git prepares the default message, before the editor opens | ✅ Even with `--no-verify` | Generate a commit message automatically, for example from the branch name |
| `commit-msg` | After you save the message in the editor | ✅ Bypass with `--no-verify` | Enforce commit message conventions |
| `post-commit` | After the commit completes | ❌ Notification only | Send notifications, trigger CI |
| `pre-merge-commit` | After a successful merge, before Git commits it | ✅ Bypass with `--no-verify` | Run final checks before committing a merge |
| `pre-push` | Before `git push` sends changes | ✅ A nonzero exit blocks the push | Keep code that fails tests from being pushed |
| `pre-rebase` | Before `git rebase` | ✅ Yes | Prevent rebasing a branch that’s already been pushed |
| `post-checkout` | After checkout or switch | ❌ Notification only | Run `npm install` automatically after switching branches |
| `post-merge` | After `git merge` or `git pull` | ❌ Notification only | Sync dependencies after a merge |
| `post-rewrite` | After `git commit --amend` or a rebase | ❌ Notification only | Rebuild an index of rewritten commits |

What I like about this design is that the names tell you what to expect. A `pre-` hook can intervene beforehand. A `post-` hook can only notify you afterward. The suffix tells you which operation it’s attached to, whether that’s a commit (`-commit`) or a push (`-push`). You can work it out without opening the docs.

### 2.3 Server-side hooks

Server-side hooks run in the remote repository, on the server behind GitHub, GitLab or Gitea. You can use them to enforce rules across the team. A client’s `--no-verify` flag has no effect on the server.

- `pre-receive` runs once per push when it reaches the server, before Git updates any refs. It reads all proposed ref updates from stdin. A nonzero exit rejects the entire push.
- `update` runs once before each ref update. This lets you set rules for individual branches, such as forbidding force pushes to `main`.
- `post-receive` runs after Git finishes updating all refs. Common uses include triggering CI, sending webhook notifications and deploying code.

> 💡 The same idea underlies GitHub Actions and GitLab CI. Conceptually, a pipeline that runs on every push is a more powerful, standardized version of `post-receive`. The implementation is different. The push event travels via a webhook to a separate runner, which checks out a fresh copy and runs the pipeline. No Git hook runs the pipeline on the Git server itself.

### 2.4 Why `.git/hooks` stays local and how teams share hooks

Git hooks have a design flaw. Git doesn’t track `.git/hooks`.

The `pre-commit` hook you painstakingly set up on your machine is missing from every teammate’s clone. That leaves the team relying on a verbal agreement, and it doesn’t take long for people to forget it.

The community has built a series of tools to close that gap. You can see how the approach has evolved.

| Tool | Ecosystem | How it works |
|------|---------|---------|
| [**husky**](https://typicode.github.io/husky/) | Node / frontend | Automatically writes hooks to `.git/hooks` during installation with `npm` |
| [**lefthook**](https://github.com/evilmartians/lefthook) | General purpose | Runs hooks in parallel across languages from one configuration file |
| [**simple-git-hooks**](https://github.com/toplenboren/simple-git-hooks) | Node | Minimal setup, zero dependencies |
| **pre-commit** | Python, with **cross-language support** | Uses a declarative `.pre-commit-config.yaml` and manages hook environments automatically |

One of the most versatile options is the [pre-commit framework](https://pre-commit.com/), a separate tool from Git’s built-in `pre-commit` hook. You declare the checks you want in YAML, and the framework installs them as Git hooks. Each hook runs in an isolated environment, keeping its dependencies separate from your project’s. Check the configuration into version control and have everyone run `pre-commit install` after cloning. The whole team now has the same guardrails.

### 2.5 Using Git hooks to enforce the green step in TDD

In the red-green-refactor cycle of test-driven development (TDD), green means the tests pass. That’s the minimum you want for every change. TDD has a familiar weakness, though. It relies on self-discipline. When you’re rushing to meet a deadline, it’s easy to hit Enter on `git commit` and forget all about that promise to run the tests.

Git hooks are a natural place to close the gap. Wire the tests into `pre-commit` or `pre-push` and Git enforces the green step for you. The commit or push can’t go through until the tests pass.

- Running the entire suite in `pre-commit` is an antipattern. Make people wait two minutes for every commit and they’ll soon type `--no-verify` out of habit. There goes your guardrail.
- Split the work by cost. Keep `pre-commit` to quick checks that finish in seconds, such as affected unit tests, linting and type checks. Leave the full suite to `pre-push` or CI.

> 💡 **TDD and hooks follow the same pattern.** In TDD, you write a test to define a contract, then write the implementation to satisfy it. With hooks, you define a checkpoint before performing the operation. In both cases you spell out the contract up front and enforce it at a specific point. The test case defines what the code must do. The hook enforces that contract at a particular step in version control.

I use this in my Rust project [`bitcat`](https://github.com/gqy20/bitcat). I wired fmt, clippy and over 400 tests into Git hooks with `cargo-husky`. The tests have to pass before I can push. The `err-catcher.py` script in [`cc_plugins`](https://github.com/gqy20/cc_plugins) takes it a step further. It runs on `PostToolUse` and calls `guess_phase` to infer the current phase of the TDD cycle from the command (`pytest` → test, `git commit` → git, `ruff` → lint). It matches error patterns to classify failures as `TEST-FAIL`, `TIMEOUT` or `PERMISSION`. That gives me structured data about test failures even when an agent runs the tests.

### 2.6 Git hooks in my `quick-template` project

Here’s the actual `.pre-commit-config.yaml` I ship with the Python template in [`quick-template`](https://github.com/gqy20/quick-template), my open-source, Copier-based project template for multiple languages.

```yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v6.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-added-large-files
      - id: check-json
      - id: check-merge-conflict
      - id: debug-statements

  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.14.10
    hooks:
      - id: ruff
        args: [--fix, --exit-non-zero-on-fix]
      - id: ruff-format

  - repo: https://github.com/rhysd/actionlint
    rev: v1.7.10
    hooks:
      - id: actionlint
        args: [-shellcheck=]

  - repo: https://github.com/pre-commit/mirrors-mypy
    rev: v1.14.1
    hooks:
      - id: mypy
        additional_dependencies:
          - pyproject.toml
          - rich>=13.0.0
        args: [--config-file=pyproject.toml]
```

Each repository handles a different set of checks.

- **The first repository**, the official `pre-commit-hooks`, covers basic hygiene. It strips trailing whitespace, fixes final newlines, validates YAML and JSON, and catches large files, leftover merge conflict markers and debugging calls like `breakpoint()`. I’d want at least these checks in any project.
- **The second repository** provides `ruff`, currently the fastest Python linter and formatter. The `--fix` flag applies fixes automatically. With `--exit-non-zero-on-fix`, even a successful fix fails the commit so you have to run `git add` again.
- **The third repository** provides `actionlint`, which checks GitHub Actions workflow files. CI configuration is code. You can lint it too.
- **The fourth repository** provides `mypy` for static type checking.

> 💡 **Notice the pinned `rev` in every repository.** That’s the key to the pre-commit framework. Your configuration pins every hook version, so you, your teammates and CI all run exactly the same checks. That’s the reproducibility you can’t get from `.git/hooks` alone.

In 2026, modern Git hooks use declarative configurations you can share across languages and teams, with versions pinned. Keep one limitation in mind, though. All these checks run only when you reach `git commit` or `git push`.

When AI is writing code for you, that’s too late.

---

## 3. Where should hooks run when an agent writes the code?

Three things make agents hard to supervise.

1. **They’re fast.** An agent can make several tool calls a second. A person can’t keep up with every call.
2. **They’re autonomous.** You give the agent a goal. It chooses which tools to call and which files to change.
3. **They can be confidently wrong.** An agent may run a dangerous command with every confidence that it’s the right one.

With an agent like that, you need a way to apply human judgment at specific points as it works. A hook gives you that opportunity.

### 3.1 What Git hooks miss

Suppose you ask Claude Code to add a feature to a module. Between the moment you hit Enter and the moment you finally run `git commit`, Claude may already have done all of the following.

- Opened a dozen or more files with `Read`.
- Changed more than twenty files with `Edit` and `Write`.
- Used `Bash` to run `npm install`, the tests and perhaps a temporary script it wrote itself.
- Looked up several pieces of documentation with `WebFetch`.

Your `pre-commit` hook sees none of that. It wakes up at the very end, when you run `git commit`, takes one look at the diff and lets the commit through or blocks it. What if the AI has already deleted the wrong file, run a command that got out of hand or written a secret into the code? The `pre-commit` hook only sees what you’re about to commit. It might miss the problem entirely, and even if it catches it, the damage may already be done.

> ⚠️ **The timing is off.** Git hooks fire on version control events. The riskiest moments in AI coding come during tool calls. Things can go wrong at any point while the agent works, and Git hooks only stand guard at the end.

We need a new kind of hook that runs closer to the action.

### 3.2 Claude Code hooks follow the agent’s lifecycle

Claude Code moves the hook points from Git’s lifecycle to the AI agent’s. You can attach a hook to every tool call, every prompt the user submits and the start and end of every session.

If you know Git hooks, Claude Code hooks should feel familiar right away. Almost every Git event below has a close counterpart in Claude Code.

| Git hook event | Claude Code hook event | Role in the lifecycle |
|---------------|----------------------|------------------|
| `pre-commit` (check before committing) | `PreToolUse` (before a tool runs) | Intercept an action before it happens |
| `commit-msg` (validate the commit message) | `UserPromptSubmit` (before Claude processes user input) | Validate or rewrite input |
| `post-commit` (notify after a commit) | `PostToolUse` (after a tool runs) | Observe the result |
| `pre-push` (last check before a push) | `Stop` (before the agent finishes replying) | Run a final review |
| `post-checkout` (prepare the environment) | `SessionStart` (when a session begins) | Initialize the environment |
| — (no equivalent) | `SubagentStop` (when a subagent finishes) | Wrap up a subtask |

This table captures the main idea of the article. In both systems, events trigger executable scripts that follow an exit code contract. What changes is where the events come from.

> 💡 The analogy is conceptual. If you know how Git hooks intercept an action, observe its outcome or run a final check, you can use that intuition in Claude Code. The implementations don’t map one to one. The systems are independent, with different event sources and different details in their contracts.

### 3.3 Why AI coding needs guardrails

I group hooks into three categories by what they do. I’ll use these categories throughout the practical examples.

> 💡 **Three kinds of guardrails you can build with hooks**
> - 🚫 **Block dangerous actions.** Use `PreToolUse` to block `rm -rf`, writes to `.env` or commands that use `sudo`.
> - 📥 **Inject context.** Load project background automatically at `SessionStart` or add the current time or project conventions to a prompt at `UserPromptSubmit`.
> - 👁️ **Make the agent observable.** Log each tool call at `PostToolUse` so you can audit what goes on inside the black box.

The next three sections show these guardrails in action with code from my projects.

---

## 4. Claude Code hook events, contracts and configuration

### 4.1 Four configuration sources and the basic structure

You configure Claude Code hooks in settings files. The [official documentation](https://docs.claude.com/en/docs/claude-code/hooks) lists four sources, shown here from lowest to highest priority.

- `~/.claude/settings.json` contains your user settings and applies to all your projects.
- `.claude/settings.json` contains project settings. It travels with the repository so the team can share it.
- `.claude/settings.local.json` holds your personal preferences for this project. Leave it out of version control.
- Enterprise-managed policy takes top priority.

The basic structure is an event, an optional matcher and an array of hooks.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/check-style.sh",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

Three settings are worth a closer look.

- **matcher** uses a case-sensitive regular expression to match tool names. `Write` won’t match `write`. Only `PreToolUse` and `PostToolUse` use the `matcher` field to match tool names. `SessionStart` filters by `source` and `PreCompact` by `trigger` (see the table in section 4.2). The other events don’t use matchers. Use `Write|Edit` to match tools that write files, `mcp__.*` to match all MCP tools and `*` (or an empty matcher) to match everything.
- **`$CLAUDE_PROJECT_DIR`** is an environment variable Claude Code sets to the project root. Use it to refer to hook scripts in the project so Claude can find them from any subdirectory.
- **timeout** sets a time limit in seconds for each hook command. If a command runs over the limit, Claude Code cancels it without affecting other hooks.

> 💡 **MCP tool names** follow the pattern `mcp__<server_name>__<tool_name>`. One example is `mcp__article-mcp__search_literature`. Use `mcp__article-mcp__.*` to intercept every tool call to that particular MCP server.

This excerpt from my `Skills_demo` project shows how multiple events, matchers and hooks fit together in a real configuration.

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/check-pdf-updates.sh", "timeout": 5 },
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/intent-detect.sh", "timeout": 10 },
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/update-status.sh", "timeout": 5 }
        ]
      }
    ],
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/session-start.sh", "timeout": 10 },
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/fix-reasoning.sh", "timeout": 15 }
        ]
      }
    ],
    "PostToolUse": [
      { "matcher": "Write|Edit", "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/track-skills-change.sh", "timeout": 5 },
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/capture-reasoning.sh", "timeout": 3 }
      ]},
      { "matcher": "TaskCreate|TaskUpdate", "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/detect-task-complete.sh", "timeout": 5 }
      ]}
    ]
  }
}
```

Notice the two matchers under `PostToolUse`. The `Write|Edit` matcher triggers file change tracking. The `TaskCreate|TaskUpdate` matcher triggers a check for completed tasks. Matchers let you route the same event to different hooks by tool type, so each hook handles just the calls it cares about.

### 4.2 The nine official events at a glance

This is the table I refer to most often when writing Claude Code hooks. There are just nine events in the [official documentation](https://docs.claude.com/en/docs/claude-code/hooks). I’ve arranged them in the order you’d encounter them in the agent’s lifecycle.

| Event | When it fires | Can it block? | Matcher support | Typical uses |
|------|---------|---------|:----------:|---------|
| `SessionStart` | A session starts or resumes | ❌ Only the user sees stderr | ✅ (source) | Load project context, install dependencies |
| `UserPromptSubmit` | After the user submits a prompt, before Claude processes it | ✅ Can discard the prompt | ❌ | Validate input, add context or the current time |
| `PreToolUse` | After Claude generates tool arguments, before execution | ✅ Can block the tool call | ✅ (tool name) | Block dangerous commands, automatically approve read-only operations |
| `PostToolUse` | After a tool runs successfully | ⚠️ Can send feedback to Claude | ✅ (tool name) | Format files, track changes, log activity |
| `Notification` | Claude needs permission or hits an idle timeout | ❌ | ❌ | Send desktop notifications |
| `Stop` | Before the main agent finishes its response | ✅ Can keep the agent working | ❌ | Run a final review or tests |
| `SubagentStop` | Before a subagent (Task) finishes | ✅ Can keep the subagent working | ❌ | Wrap up a subtask |
| `PreCompact` | Before context compaction | ❌ | ✅ (manual/auto) | Save key information before compaction |
| `SessionEnd` | A session ends | ❌ | ❌ | Clean up, write statistics to disk |

Pay close attention to the “Can it block?” column. It tells you how far each hook can go. `SessionStart` can inject context but can’t block the session. The three places you can really hit the brakes are `UserPromptSubmit`, `PreToolUse` and `Stop`. By `PostToolUse` the tool has already run, but you can still give Claude feedback so it can correct course.

> ⚠️ **Guard against infinite loops in `Stop`.** When you use `Stop` to keep the agent working, look for `stop_hook_active` in the input. A value of `true` means the previous Stop hook caused the agent to continue. Check that flag or read the transcript. Otherwise Claude may try to stop, get blocked, keep working, trigger Stop again and get blocked all over again.

### 4.3 The input contract for JSON on stdin

Git hooks have three input channels. Claude Code hooks **all read a single JSON object from stdin**. Every event includes `session_id`, `transcript_path`, `cwd`, `permission_mode` and `hook_event_name`, along with fields specific to that event.

Here’s the JSON a `PreToolUse` hook receives.

```json
{
  "session_id": "abc123",
  "hook_event_name": "PreToolUse",
  "tool_name": "Bash",
  "tool_input": {
    "command": "rm -rf /tmp/data"
  }
}
```

A `PostToolUse` hook also gets `tool_response`, which tells you how the tool call turned out.

```json
{
  "hook_event_name": "PostToolUse",
  "tool_name": "Write",
  "tool_input": { "file_path": "/path/to/file.py", "content": "..." },
  "tool_response": { "filePath": "/path/to/file.py", "success": true }
}
```

> 💡 A hook learns much more than “an event happened.” It gets structured context with the full set of arguments. You can inspect `tool_input.command` to decide whether a particular command is dangerous and `tool_input.file_path` to decide whether to allow a write to that file. That richer input lets you build more precise guardrails than you can with Git hooks.

### 4.4 The output contract for exit codes and JSON

How does a hook tell Claude Code what to do? An exit code handles simple decisions. JSON gives you more control.

**The exit code contract** follows the same idea as Git hooks, with a few more distinctions.

| Exit code | Meaning | What happens |
|:-----:|------|------|
| `0` | Success | stdout goes into the transcript (into context for `UserPromptSubmit` and `SessionStart`) |
| `2` | **Blocking error** | **Claude receives stderr as feedback** so it can respond automatically |
| Other | Non-blocking error | Only the user sees stderr, and execution continues |

What makes `exit 2` special is that Claude itself can receive the error message as feedback. It sees why you blocked the action and can try another approach. Git hooks report errors to a person. Claude Code hooks can report them to the AI, closing a feedback loop that Git hooks lack.

> ⚠️ **The behavior depends on the event.** When a hook returns `exit 2`, **only some events pass stderr to Claude**. Those are `PreToolUse`, `PostToolUse`, `Stop` and `SubagentStop`. For `UserPromptSubmit` (which discards and rejects the prompt), `Notification`, `PreCompact`, `SessionStart` and `SessionEnd`, the `exit 2` message goes only to the user. It stays out of Claude’s context. Check the official event-by-event table whenever it matters who sees an error.

**JSON output** gives you finer control. The available fields depend on the event.

- For `PreToolUse`, return `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow|deny|ask","permissionDecisionReason":"..."}}` to allow the tool call, deny it or prompt the user for a decision.
- For `PostToolUse`, the tool has already run. Return `{"decision":"block","reason":"..."}` to tell Claude there’s a problem with the result.
- For `UserPromptSubmit`, return `{"decision":"block","reason":"..."}` to discard and reject the prompt, or use `additionalContext` to quietly add context to it.
- For `Stop`, return `{"decision":"block","reason":"..."}` to keep Claude working. For instance, “The tests are still failing. Keep going.”
- For `SessionStart`, return `{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"..."}}` to load project background into the session.

> 💡 The most powerful option is **`permissionDecision` in `PreToolUse`**. Your hook can return `allow` for safe, read-only operations to skip permission checks and save time, `deny` to block a dangerous operation and explain why, or `ask` to let the user decide an ambiguous case. You’ve effectively written your own permission policy in code.

### 4.5 A real hook in 20 lines of Bash

I use `detect-task-complete.sh` as a `PostToolUse` hook with a `TaskUpdate` matcher. When a task’s status changes to `completed`, the hook automatically looks for skills the task produced and flags them as candidates for an upgrade.

```bash
#!/bin/bash
# Flag skills for a possible upgrade when a task finishes
# Run when TaskUpdate sets the status to completed

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/common.sh"
init_colors
check_jq || exit 0   # If jq is missing, exit quietly and let the task continue

# 1. Read JSON from stdin
INPUT=$(cat)
TOOL_NAME=$(echo "$INPUT" | jq -r '.tool_name // ""')
TASK_ID=$(echo "$INPUT" | jq -r '.tool_input.taskId // ""')
NEW_STATUS=$(echo "$INPUT" | jq -r '.tool_input.status // ""')

# 2. Continue only for a TaskUpdate with status completed
if [ "$TOOL_NAME" != "TaskUpdate" ] || [ "$NEW_STATUS" != "completed" ]; then
  exit 0
fi

# 3. Find the k_ skill directories created by this task
K_SKILLS=()
for skill_dir in "$SKILLS_DIR"/${TASK_ID}_*; do
  if [ -d "$skill_dir" ] && [ -f "$skill_dir/SKILL.md" ]; then
    K_SKILLS+=("$(basename "$skill_dir")")
  fi
done
[ ${#K_SKILLS[@]} -eq 0 ] && exit 0

# 4. Set upgrade_pending in an atomic update to the task file
SKILLS_JSON=$(printf '%s\n' "${K_SKILLS[@]}" | jq -R . | jq -s .)
atomic_json_update "$TASKS_FILE" \
    --arg tid "$TASK_ID" --argjson skills "$SKILLS_JSON" \
    '.tasks[$tid].upgrade_pending = true | .tasks[$tid].upgrade_candidates = $skills'

# 5. Print a notice to the transcript and exit successfully
echo -e "${GREEN}📋 Task complete. Skills flagged for review.${NC}"
echo -e "${BLUE}Upgrade candidates${NC}: ${K_SKILLS[*]}"
exit 0
```

This script follows a **standard five-step pattern for writing hooks**.

1. **Read the input.** Use `cat` to read stdin and `jq` to extract `tool_name` and the fields you need from `tool_input`.
2. **Check the guard condition.** If the event is outside the hook’s scope, let it through with `exit 0`. It’s essential that a hook stay silent on unrelated events.
3. **Run the business logic.** Scan the file system for skills the task produced.
4. **Apply the side effects.** Update the JSON task file atomically.
5. **Write the output.** Use `echo` to write to stdout so the user sees the message in the transcript, then return `exit 0` to let execution continue.

> ⚠️ **The hook is deliberately non-blocking.** By the time `PostToolUse` fires, `TaskUpdate` has already run. It’s too late to stop it. The hook observes the result and records what changed. That’s exactly the kind of follow-up `PostToolUse` is good for.

You can use this five-step pattern (input → guard → logic → side effects → output) for most Claude Code hooks.

---

## 5. How I used hooks to build APM for a Claude Code agent

### 5.1 The agent was a black box

After several months of heavy Claude Code use, my biggest frustration had little to do with how smart it was. I couldn’t tell what it had actually done.

By the end of a session, Claude might have changed dozens of files, run dozens of commands and called a few MCP tools. All I could see was the end result. Where had it stalled for three minutes? Which kinds of tools did it call most often? Which session burned through the most tokens? Which operations kept failing? I had no idea.

It felt like running a backend service without metrics, logs or tracing. I wouldn’t put up with that on the backend. Why put up with it in an agent?

### 5.2 Reporting and visualizing events throughout a session

My solution was to use hooks to report every key event in Claude Code, store the events in a database and visualize them with a separate tool.

At the heart of it is a hook configuration that subscribes to just about everything. Here’s a generalized version with my actual paths replaced.

```json
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "command",
        "command": "AI_PAD_SOURCE=claude_code bash \"$HOME/.ai-pad/hooks/sender.sh\"" }] }],
    "SessionStart":     [{ "hooks": [{ "type": "command",
        "command": "AI_PAD_SOURCE=claude_code bash \"$HOME/.ai-pad/hooks/sender.sh\"" }] }],
    "PreToolUse":  [{ "matcher": "*", "hooks": [{ "type": "command",
        "command": "AI_PAD_SOURCE=claude_code bash \"$HOME/.ai-pad/hooks/sender.sh\"" }] }],
    "PostToolUse": [{ "matcher": "*", "hooks": [{ "type": "command",
        "command": "AI_PAD_SOURCE=claude_code bash \"$HOME/.ai-pad/hooks/sender.sh\"" }] }],
    "Stop":        [{ "hooks": [{ "type": "command",
        "command": "AI_PAD_SOURCE=claude_code bash \"$HOME/.ai-pad/hooks/sender.sh\"" }] }]
  }
}
```

I call this system **AI_PAD**. Think of it as a data collector for AI activity. When a Claude Code event fires, a hook runs `sender.sh`, which sends the event over HTTP for storage in a database. From there, cc-insights visualizes the data.

```
Claude Code event ──hook──▶ sender.sh ──HTTP──▶ Database ──▶ cc-insights views
```

The `sender.sh` script reads JSON from stdin, adds a timestamp and a source identifier, and sends it to a local service asynchronously. The important part is that it starts the transfer in the background and immediately calls `exit 0`. An observability hook should never let logging slow down execution (see section 7).

You can see the whole process of subscribing, forwarding and visualizing in **Agent Watch**, a working implementation you can inspect and try in my open-source desktop pet [`bitcat`](https://github.com/gqy20/bitcat).

- **Subscribe.** Install a read-only hook in the user’s `~/.claude/settings.json` that covers all nine official events. It only observes. It makes no approval decisions and leaves prompts untouched.
- **Forward.** A PowerShell script reads JSON from stdin, wraps it in a versioned envelope (`schema: bitcat.agent-hook.v1`) and sends it over TCP to `127.0.0.1:5342` on the same machine. If delivery fails, the script logs the error and returns `exit 0` so it never blocks Claude.
- **Visualize.** The desktop pet’s monitor shows session status, running commands and hook events in real time in a floating window. You can also watch Claude Code or Codex running on other machines over a LAN or Tailscale.

The generalized AI_PAD configuration above comes from my personal collector. For a complete public reference implementation with remote monitoring, see bitcat’s [Agent Watch Hooks documentation](https://github.com/gqy20/bitcat/blob/main/docs/guide/agent-watch-hooks.md).

### 5.3 What I got wrong about hooks and downstream events

While I was building this system, I took something for granted. I only realized my mistake later, when I dug into the source code.

I’d seen event names like `PostToolBatch`, `PostToolUseFailure`, `PermissionRequest` and `PermissionDenied` in AI_PAD. None appeared in the official documentation. I figured Claude Code must have an open hook contract that let me define events of my own and extend the event bus.

I was wrong.

Claude Code **fires only the nine official events**. The “Hook Events” section of the official [hooks reference](https://docs.claude.com/en/docs/claude-code/hooks) lists those nine and no others. Add an event called `PostToolUseFailure` to `settings.json` and it’ll never fire. So where did those other “events” come from? The downstream scripts derived them.

- Failure events like `PostToolUseFailure` work exactly the way [`cc_plugins`](https://github.com/gqy20/cc_plugins) handles them in [`err-catcher.py`](https://github.com/gqy20/cc_plugins). The script hooks into the official `PostToolUse` event. Once it has the Bash tool’s `tool_response`, it uses regular expressions to decide whether a line of output indicates failure. It classifies `FAILED` and `AssertionError` as `TEST-FAIL`, `timeout` as `TIMEOUT` and `Permission denied` as `PERMISSION`. The script **infers** the failure event. Claude Code never reports one directly.
- The same goes for `PostToolBatch`, which marks the end of a batch of tool calls. The collector groups consecutive `PostToolUse` events and labels the batch. It infers `PermissionRequest` and `PermissionDenied` from the `permissionDecision` field in `PreToolUse`.
- **Agent Watch** in [`bitcat`](https://github.com/gqy20/bitcat) makes the distinction even clearer. Hooks in Claude Code and Codex wrap session events in a common envelope and forward them to the desktop pet’s local TCP monitor. The pet gives you a read-only view of recent sessions, current status, running commands, hook events and away alerts. Each “event” bitcat sees is an envelope it defines itself. The data still originates in the official events.

The part you can extend is the data processing that happens downstream. The event bus itself is fixed.

> 💡 **I had to rethink my original distinction.** I’d described Git hooks as a closed system and Claude Code hooks as an open one. That doesn’t hold up. Both have a fixed set of events. Git hardcodes them in the binary, and Claude Code offers just those nine. The real difference is how much structure you get in the input. Git hooks mostly receive raw file paths or lists of refs on stdin. Claude Code hooks receive structured JSON with full arguments and fields like `tool_input.command`, `tool_input.file_path` and `tool_response.success`. That structure lets you derive precise new categories downstream, forward events across systems and build APM. It’s hard to do as much with Git hooks. The extra flexibility comes from richer input, even with a fixed set of events.

> 💡 **That’s APM for AI agents.** On the backend we have Datadog and SkyWalking for application performance monitoring. In CI we have run duration statistics from GitHub Actions. We can give an AI agent the same kind of visibility with **hooks, a collector and a dashboard**. Compare that with Git’s `post-receive` notifications from section 2. Git gives you discrete events, one notification per push. Claude Code lets you follow every tool call across an entire session. You can see how the agent got from start to finish, well beyond what a single commit tells you.

### 5.4 What cc-insights reveals about hook activity

Collecting data is pointless if you never analyze it. So I wrote [`cc-insights`](https://github.com/gqy20/cc-insights) in Go to read the data reported by the hooks and turn it into charts.

Two components work directly with hook data.

- **`EventHookChart`** counts events by type (`PreToolUse`, `PostToolUse`, `Stop` and so on) so you can see at a glance where in the lifecycle the agent is busiest.
- **`HookStatChart`** counts calls by tool name (`Bash`, `Write`, `Edit`, `mcp__*`) so you can see which tools the agent relies on most.

Now I can answer the questions I started with. I can see when an agent spent most of a session rerunning tests through `Bash`. An unusually high `Write` count tells me the agent rewrote a lot of files wholesale instead of making incremental edits. And for `Task` subagents, I can see a strong correlation between the frequency of `SubagentStop` events and token usage.

---

## 6. How Git hooks and Claude Code hooks work together

By now you might be wondering whether you still need Git hooks once you have Claude Code hooks. You do. They guard different stages of the work, and you need both.

### 6.1 Two layers of checks in a complete workflow

Follow a change from the moment Claude starts writing code to the moment it lands on the main branch. A `PostToolUse` hook checks and tracks each `Write` or `Edit` in real time. When Claude runs `git commit` itself, `pre-commit` lints, formats and type-checks the diff about to enter the repository. At `git push`, `pre-push` and server-side hooks provide a final check on the outgoing commits, covering tests, permissions and CI.

```
Claude writes code
   │
   ├─▶ Agent behavior   PostToolUse checks and traces each Write/Edit
   │      └─ Scope       Every agent action, in real time
   │
   ├─▶ Claude runs git commit
   │      │
   │      └─▶ Code quality    pre-commit runs lint, formatting and type checks
   │             └─ Scope      The diff about to enter version control
   │
   └─▶ git push
          │
          └─▶ Final check    pre-push / server hooks for tests, permissions and CI
                 └─ Scope     The commits about to reach the remote
```

- **Agent behavior.** Claude Code hooks govern the process. They block dangerous actions, inject context and record what the agent does. They work in real time, one action at a time, and apply only to the agent in the current session.
- **Code quality.** Git hooks check the resulting code. Whether a person or an AI makes the commit, the code has to pass the same lint checks, formatting rules and tests. These checks come later and apply uniformly to everyone.

Why keep both layers? The hooks that govern agent behavior only work for people running Claude Code. Someone on the team will be using a different tool, and occasionally an agent will bypass a hook. Git hooks give you a final baseline for code from any source. That’s why I ship both `.pre-commit-config.yaml` and a `.claude/` directory in `quick-template`. Every project generated from the template gets both layers from day one.

### 6.2 When to use each kind of hook

| Dimension | Git hooks | Claude Code hooks |
|------|-----------|-------------------|
| **Trigger** | Git commands such as commit and push | Agent tool calls and session events |
| **What gets checked** | The diff about to enter the repository | Every action the agent takes |
| **What hooks can do** | Block a commit or push | Block a tool call or rewrite input |
| **Who’s covered** | Everyone, including CI | Only people running Claude Code |
| **Sharing across teams** | Check the configuration into version control ✅ | Put the hooks in `.claude/settings.json` ✅ |
| **Observability** | Limited to commit logs | Events across the entire workflow |
| **Timeout risk** | Slower commits | A 60-second timeout and a blocked main loop |

### 6.3 Keep heavy work out of hooks

The most common trap I see is asking a hook to do too much.

- With Git, someone puts the entire test suite in `pre-commit`. Every `git commit` now takes two minutes. People lose patience and start typing `--no-verify` by reflex. Once a hook slows down the usual workflow that much, it might as well be gone.
- In Claude Code, each hook has a **default timeout of 60 seconds** and **blocks the main loop**. Claude Code runs matching hooks for the same event in parallel and automatically deduplicates identical commands, but the main loop still waits for every hook to finish. Make a synchronous call to a slow API in `PostToolUse` and the agent sits there waiting.

> ⚠️ Keep hooks fast and lightweight. Run expensive work such as a full test suite, a slow API request or a large language model call asynchronously. All the hook needs to do is put a job on a queue and immediately return `exit 0`. That’s how my `sender.sh` works. It captures the event, sends it in the background and returns right away so Claude never has to wait for delivery.

---

## 7. Five principles for writing good hooks

The same principles apply to Git hooks and Claude Code hooks.

1. **Keep them fast.** A hook runs on the critical path and should return in milliseconds. Cache results to avoid recomputing them and run work asynchronously whenever possible. One slow hook can ruin the whole workflow.
2. **Decide how to handle failure.** Either block the operation and give the user or AI a clear reason, or quietly let it through. A silent partial failure can leave you with strange behavior that’s hard to diagnose.
3. **Make them idempotent.** The same event can fire more than once, especially with Claude Code tool calls. Repeated runs shouldn’t create duplicate records or compound errors.
4. **Make the hooks themselves observable.** Log what each hook does. Otherwise, when something goes wrong, you won’t know which hook failed, at what step or why.
5. **Use least privilege.** Hooks automatically run arbitrary shell commands. That power creates an attack surface. Use absolute paths to invoke scripts, skip sensitive files and directories (`.env`, `.git/` and directories containing keys), quote every variable (`"$VAR"` instead of `$VAR`) and check for path traversal (`..`).

---

## 8. Conclusion

Think back to the two hooks at the beginning. Git hooks give the team a shared standard for code quality. Whoever makes the commit has to pass the same lint checks and tests (well, there’s always `--no-verify`). Claude Code hooks give people a say in how the AI behaves. However autonomous the agent is, it has to follow rules a person set in advance. Those rules spell out what’s off limits, what to report when the work is done and when to stop in the face of danger.

Both systems have a fixed list of events. Git hardcodes them in the binary, and Claude Code provides just nine. The structured input a hook receives still gives you plenty of room to build your own processing downstream. That’s how I built both AI_PAD and bitcat.

The next time you add a hook to a project, remember that you’re writing a contract between you and whoever runs the code, human or AI.

---

## References

- [Official Git hooks documentation (githooks)](https://git-scm.com/docs/githooks) — The authoritative definitions of all Git hooks
- [Pro Git: Customizing Git - Git Hooks](https://git-scm.com/book/en/v2/Customizing-Git-Git-Hooks) — A detailed guide to client-side and server-side hooks
- [Claude Code Hooks Reference](https://docs.claude.com/en/docs/claude-code/hooks) — The nine events and their input and output contracts
- [pre-commit framework](https://pre-commit.com/) — A declarative framework for managing Git hooks across languages
- [`quick-template`](https://github.com/gqy20/quick-template) — The source of the `.pre-commit-config.yaml` shown here and the project template that includes both layers of checks
- [`Skills_demo`](https://github.com/gqy20/Skills_demo) — The source of the `settings.json` hook configuration and `detect-task-complete.sh` in this article
- [`cc_plugins`](https://github.com/gqy20/cc_plugins) — A collection of Claude Code plugins and hook scripts, including `err-catcher.py` and `notify.sh`
- [`bitcat`](https://github.com/gqy20/bitcat) — The desktop pet that uses cargo-husky to enforce passing tests in section 2.5 and Agent Watch to consume hook events in section 5.3
- [`cc-insights`](https://github.com/gqy20/cc-insights) — The Go visualization tool for agent APM in section 5
