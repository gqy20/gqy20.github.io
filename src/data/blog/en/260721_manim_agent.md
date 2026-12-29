---
id: "260721_manim_agent"
title: "Building an AI Pipeline for Math Lessons with Manim"
type: "tutorial"
date: "2026-07-21"
updated: "2026-07-21"
author: "Qingyu Ge"
category: "AI Coding"
tags: ["Manim","Claude Agent SDK","Agent pipelines","Quality gates","EdTech"]
excerpt: "How our team turned a topic into an editable, narrated math animation with staged agents, a structured lesson plan, Manim rendering, automated checks, repair loops and an inspectable record of each run."
coverImage: ""
published: true
slug: "260721_manim_agent"
fullContent: false
---

# Building an AI Pipeline for Math Lessons with Manim

> Source repository: [https://github.com/gqy20/manim-agent](https://github.com/gqy20/manim-agent)
>
> Project version: manim-agent (Claude Agent SDK + Manim CE + FastAPI + Next.js + PostgreSQL)
>
> The screenshots come from completed task `ebb4acfb`, a narrated, high-definition lesson on parabolas and quadratic functions with a target length of 60 seconds.

---

## 1. The teaching problem

Generating a video is only part of what a teacher needs. In math and physics, the facts must be correct, the derivation complete and the pace right for learning. The novelty and unpredictability that work in entertainment can get in the way of a lesson.

We built *Zhihui Kepu* so teachers, students and science communicators could make high-quality animations for math and science lessons more easily. The project won first prize in the “Lighting Up Rural Classrooms” track at the inaugural Xiaoyou Kewei AI open-source public benefit challenge.

We wanted to give creators the entire production process. They get a lesson script, the Manim source and the final video. They can edit and maintain the intermediate work. A language model first writes the lesson, then translates it into Python that follows Manim conventions. Manim renders the animation.

---

## 2. System architecture

**Agents coordinate production. Manim draws the animation.** The agent calls a language model to reason through the work and invokes Manim as a tool. The user supplies a subject. A planning agent produces a `build_spec`, a drafting agent writes `scene.py`, an implementation agent renders and checks the result, a review agent evaluates visuals and timing, and a composition agent delivers the video, source and script.

We tried three other approaches along the way.

| Approach | What went wrong |
|---|---|
| Ask an LLM to produce the whole lesson in one pass | We couldn’t tell where a failure originated. Retrying meant starting over. Three runs of the same script produced different results. |
| Use a text-to-video model such as Sora or Veo | The result was difficult to edit. Math notation and terminology often came out wrong. In one case the Chinese name for the Pythagorean theorem contained the wrong character. We couldn’t isolate the faulty frame in the process. |
| Pair a teacher with a Manim engineer | A 60-second lesson took two to three days. That couldn’t meet the demand of a rural classroom program. |

Our system breaks the work into **stages with checks, self-review and a recorded execution history**. We can inspect, edit and reuse the `build_spec`, `scene.py`, rendered clips and review report. A failure means rerunning the affected stage. The debug view exposes its fields for comparison.

The architecture has four layers.

| Layer | Responsibilities | Key technologies |
|---|---|---|
| User interface | Submit tasks, track progress, download files and inspect runs | Next.js 16, React 19, Tailwind 4 |
| Orchestration | Schedule tasks, enforce stage requirements, recover from errors and record execution | FastAPI, Claude Agent SDK, 8 skills |
| Tools | Generate content, render scenes, review visuals and synthesize narration | Manim CE, FFmpeg, Qwen3.5-397B-A17B, TTS |
| Data | Persist tasks, write intermediate files and store video | PostgreSQL (Neon), Cloudflare R2 |

![Figure 2-1. Six agent stages with quality checks, repair and observability across the pipeline.](/blog/260721_manim_agent_11.png)

---

## 3. Building the pipeline

Sections 3.1 and 3.2 cover tools and setup. In sections 3.3 to 3.5 we turn the input into a JSON `build_spec`, translate it into `scene.py`, then render with Manim and run three checks. Each step specifies the inputs, outputs and acceptance criteria for a working first version.

---

### 3.1 Working with Qoder

We used [Qoder](https://qoder.com/zh) for some development tasks. Its [website](https://qoder.com/zh) describes an agentic coding platform available as a desktop application, JetBrains plugin, CLI and mobile app.

One useful workflow was to have Qoder run the backend with `uvicorn backend.main:app --port 8471` and the frontend with `pnpm dev --port 3147`. It could then open the Logs and Code tabs at `/tasks/{id}`, switch to phase 2B under `/debug` and read the system prompt. The agent handled startup, browser navigation and log inspection. We could focus on asking why a particular line said ERR.

> See [qoder.com/zh](https://qoder.com/zh) for more about the tool.

![Figure 3-1. The Qoder homepage.](/blog/260721_manim_agent_10.png)

---

### 3.2 Setting up the environment

These three steps get a minimal deployment running.

**1. System requirements**

- Python 3.12 or later, as specified in `.python-version`
- [Manim Community Edition](https://www.manim.community/) 0.20.1 or later
- FFmpeg on the `PATH` so Manim can assemble the MP4

**2. Dependencies and startup**

```bash
git clone https://github.com/gqy20/manim-agent.git && cd manim-agent
uv sync --group dev
uv pip install -e .
make install         # Also install the frontend Node dependencies
```

The project also supports `pip install -e ".[dev]"`. Its Makefile provides `make dev-backend`, `make dev-frontend`, `make test`, `make lint` and `make clean`.

**3. Environment variables**

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Passed to the child process via `claude_agent_sdk` |
| `DATABASE_URL` | PostgreSQL task storage on Neon |
| `R2_*` | Optional Cloudflare R2 uploads through `storage/r2_client.py` |
| `MANIM_AGENT_TEST_MODE=1` | Run the pipeline inline for tests only |
| `NEXTJS_HOST` / `NEXT_PORT` | Next.js development proxy address |

> **Model choice.** We used **Qwen/Qwen3.5-397B-A17B** on [ModelScope](https://www.modelscope.cn). The provider’s Anthropic-compatible API gateway connected it to `claude_agent_sdk`.

**4. Platform notes**

- On Windows with Python 3.13, running child processes can cause compatibility issues with the default ProactorEventLoop. The project uses a dedicated thread and a separate asyncio loop, as described in `src/manim_agent/pipeline.py` and `AGENTS.md`. No extra configuration is needed.
- Start FastAPI with `make dev-backend` at 127.0.0.1:8471, then Next.js with `make dev-frontend` at localhost:3147. If that port is busy, use `make dev-frontend FE_PORT=3148`.

---

### 3.3 Generating the lesson script

The user enters a topic, such as Newton’s first law or a proof of the Pythagorean theorem. The language model organizes it into a teaching plan with learning goals, smaller concepts, visual descriptions, narration and a pace for each animation.

There are two reasons to start here. When a model goes straight to code, the structure often falls apart. A script lets it plan the full explanation first. The script is also valuable to the teacher, who can change the lesson and regenerate the animation.

**The structured lesson plan**

The only accepted output here is JSON saved to `backend/output/{task_id}/phase1_planning.json`. Both `PLANNING_SYSTEM_PROMPT` and a Pydantic schema constrain the structure.

```json
{
  "mode": "concept-explainer",
  "learning_goal": "Show how a, b and c shape the parabola y = ax²+bx+c and determine its geometry.",
  "audience": "Secondary school students new to quadratics",
  "target_duration_seconds": 60,
  "beats": [
    {
      "id": "beat_001_intro",
      "title": "Start with the simplest form",
      "visual_goal": "Plot y = x² on a pair of axes. Use points or a smooth curve to show the U shape.",
      "narration_intent": "The simplest quadratic is y = x². Its graph is a parabola, shaped like a symmetrical valley.",
      "target_duration_seconds": 10.0,
      "required_elements": ["Cartesian axes", "Parabola y = x²", "Labels for the origin and axis of symmetry"],
      "segment_required": true
    }
    // ... 3–6 beats in all
  ]
}
```

The seven required fields are `id`, `title`, `visual_goal`, `narration_intent`, `target_duration_seconds`, `required_elements` and `segment_required`. They are specified in `prompts.py` and `PHASE2_SCRIPT_DRAFT_SYSTEM_PROMPT`. The schema gives us three benefits.

- **Validation.** Pydantic can report a missing field or incorrect type immediately.
- **Reuse.** Phase 2A drafts, phase 2B implementation, phase 3.5 narration and phase 4 audio scheduling all use the same `build_spec`. The code and the script have a common source.
- **Reproducibility.** The debug view displays the JSON, so we can compare individual fields as we tune the prompt.

**Beats are the smallest units of a lesson**

The default is **three to six beats**. Each introduces one new teaching point. Our parabola lesson had five, progressing from the simplest form to the effect of coefficient *a* on the opening, shifts involving *b* and *c*, the vertex and finally a synthesis. The sum of the beats’ `target_duration_seconds` should fall within two seconds of the overall target.

**Where planning ends and coding begins**

The plan says what to teach, how quickly to teach it and what the viewer should see. The next stage writes the Manim code.

| Planning decision | What remains for implementation |
|---|---|
| `visual_goal` describes the desired picture | Choose and arrange Manim mobjects |
| `narration_intent` captures the idea to explain | Phase 3.5 refines the wording with `NARRATION_SYSTEM_PROMPT` |
| `target_duration_seconds` sets a time budget | Assign explicit `run_time + wait` values and check the 80% and 60% thresholds in section 3.4 |
| `required_elements` lists what must appear | Choose animation techniques and components |
| `segment_required` indicates a separate clip | Decide how to split rendering by beat |

`PLANNING_SYSTEM_PROMPT` explicitly forbids writing code, editing files and running a shell during planning.

**Three checks on the script**

- **Structure.** `pipeline_gates.apply_phase2_build_spec_defaults` checks required fields. The JSON must pass Pydantic validation before section 3.4.
- **Count.** The plan needs three to six beats. The agent merges or splits them as needed.
- **Feasibility.** Each `visual_goal` must be achievable in Manim CE. If the model requests something unsupported, such as an interactive 3D hologram, `phase1_validation` rejects it and requests a rewrite.

**Editing a lesson as a teacher**

A teacher can change beat 3 from 14 to 18 seconds or replace the visual goal for beat 5 by editing `phase1_planning.json` and rerunning downstream work. There’s no need to ask the model to plan the lesson again. The narration in phase 3.5 and audio timing in phase 4 derive from that same file.

---

### 3.4 Generating the animation code

We split generation into **planning, drafting and implementation**, with a distinct contract for each stage.

**Phase 1. Plan the lesson**

- `PLANNING_SYSTEM_PROMPT` produces only the `build_spec` JSON. Section 3.3 describes the schema and beat rules.

**Phase 2A. Draft the script without rendering**

- Use `PHASE2_SCRIPT_DRAFT_SYSTEM_PROMPT`.
- Read the `/scene-build` skill once at `plugins/manim-production/skills/scene-build/SKILL.md`. Follow its guidance on beat order, CJK text, animation patterns and components when writing `scene.py`.
- **Check timing.** Explicit `run_time + wait` must account for at least 80% of each beat’s target and 60% of the total target. If the draft falls short, the agent keeps editing. It can’t simply report a deviation.
- The only output is `phase2_script_draft`, with `scene_file`, `scene_class`, `source_code` and `beat_timing_seconds`.

**Phase 2B. Implement, render and check**

- Use `IMPLEMENTATION_SYSTEM_PROMPT`.
- Starting from the accepted draft, follow `/scene-build` to implement the scene, render it with Manim, run a geometry audit through `/layout-safety` and extract frames for visual inspection with `/render-review`.
- When a blocking issue appears, repair `scene.py`, render again and repeat the audits until they pass.

The Code tab for the parabola task shows the final `scene.py`, including the complete `ParabolaScene` class, beat sequence and render command.

![Figure 3-3. The generated scene.py in the task’s Code tab.](/blog/260721_manim_agent_02.png)

---

### 3.5 Rendering and automatic repair

Our renderer runs **three checks and a repair loop**.

**First, render with Manim**

- The CLI entry is `python -m manim_agent "..." -o output.mp4` in `__main__.py`. The pipeline can also call Manim CE through `segment_renderer.py`.
- The high, medium and low quality settings map to `-qh`, `-qm` and `-ql`.
- `hooks.py` restricts output to `backend/output/{task_id}/`.

**Second, audit geometry with layout-safety**

- At the end of phase 2B, `pipeline_layout_audit.py` calls `scripts/layout_safety.py` to detect overlaps between axis-aligned bounding boxes (AABBs).
- Every beat with two or more mobjects must run in `--refine` mode, even if the scene looks sparse.

**Third, inspect frames with render-review**

- `render_review.py` uses FFmpeg to extract frames from `final.mp4` into `phase2b_review_frames/`. A vision model evaluates each frame using the `/render-review` criteria.
- The report contains `approved`, `blocking_issues` and `suggested_edits`.

**The repair loop**

- A blocker in any check triggers `phase2_script_repair_prompt`, built by `pipeline_phases12.build_phase2_script_repair_prompt`. The agent edits `scene.py`, rerenders and repeats all three checks.
- If the SDK omits structured output, `dispatcher.py` scans the filesystem and reconstructs a `PipelineOutput`. A transient SDK failure doesn’t have to discard the whole run.

The log for the parabola lesson shows **five failures and five recoveries** in phase 2B. The first failure was `Render ParabolaScene with manim at high quality`. The next attempts corrected the import path, replaced `GrowFromArrow` with `GrowArrow`, fixed the `set_stroke` argument `dash_length`, fixed the `Flash` radius parameter and ran the layout audit with the correct script path. The agent finally passed its self-check at `Extract 6 sample frames at beat boundaries`.

![Figure 3-4. Five ERR entries and five successful recoveries during rendering.](/blog/260721_manim_agent_03.png)

> Our model rarely got everything right on the first pass. The useful part of the system was its ability to find a failure, repair it and leave a record we could inspect.

---

## 4. Constraining the model

Prompt tuning took the most time during development. At first we asked the model to write Manim code directly. It could generate substantial programs, but it often called nonexistent APIs, made the animation unnecessarily complicated or put objects in the wrong places.

We gradually narrowed the range of valid outputs. The following constraints improved the likelihood that the code would run.

### 4.1 Roles by stage

A model may know both mathematics and Manim, but each stage needs only part of that knowledge. We kept all system prompts in `src/manim_agent/prompts.py`.

| Phase | System prompt | Role | Prohibited actions |
|---|---|---|---|
| Global | `SYSTEM_PROMPT` | Manim engineer and educator using the Manim Coding Guidelines | Probing plugins via imports, package checks, `ls` or `find` |
| 1. Planning | `PLANNING_SYSTEM_PROMPT` | Plan teaching scenes | Write code, edit files or run a shell |
| 2A. Draft | `PHASE2_SCRIPT_DRAFT_SYSTEM_PROMPT` | Draft the scene around beats | Render, audit layout or synthesize audio |
| 2B. Implementation | `IMPLEMENTATION_SYSTEM_PROMPT` | Render and check work | Redesign beats, synthesize audio or mux streams |
| 3. Review | `RENDER_REVIEW_SYSTEM_PROMPT` | Inspect the render | Change files or fix the implementation |
| 3.5. Narration | `NARRATION_SYSTEM_PROMPT` | Write a spoken explanation | Write or change code |

Four preset suffixes in `PRESET_SUFFIXES` add requirements for `educational`, `presentation`, `proof` and `concept` modes. Reusing pieces of the system prompt across phases lets one agent take on different roles.

At `/tasks/ebb4acfb/debug`, the left panel lists five archived phases. Choose 2B Render Implementation and the system tab to see the exact prompt used in that phase.

![Figure 4-1. The phase 2B system prompt in the debug view.](/blog/260721_manim_agent_05.png)

> Saving the prompt turns each change into something we can replay and compare.

### 4.2 Coding rules

The Manim Coding Guidelines in `SYSTEM_PROMPT` and the `/scene-build` skill specify seven rules.

1. **Imports.** Use `from manim import *` from Community Edition. Avoid private ManimCairo and ManimGL APIs.
2. **Names.** Use PascalCase for scene classes and `construct` for the construction method. The main class defaults to `GeneratedScene` unless the user specifies one.
3. **Filename.** Save the main script as `scene.py` so the pipeline knows where to find it.
4. **Colors and sizes.** Use constants such as `BLUE`, `RED`, `GREEN`, `YELLOW` and `WHITE`. Keep font sizes between 24 and 48 for legibility.
5. **Render settings.** Pass `-v WARNING` to reduce log noise. Match `-qh`, `-qm` and `-ql` to the CLI’s high, medium and low settings.
6. **Pacing.** Split complex sequences into beats, introduce one new idea per beat and explicitly use `Wait()` to control the pace.
7. **File boundaries.** Write only to `backend/output/{task_id}/`. The `PreToolUseHookSpecificOutput` in `hooks.py` silently denies writes outside the task directory.

### 4.3 Limiting animation complexity

We use three measurable constraints.

- **Timing.** Apply the 80% and 60% thresholds from section 3.4. Keep editing until the draft meets them.
- **Geometry.** Compare the AABB `overlap_report` from the second check in section 3.5 against the rules in `/layout-safety`.
- **Structure.** `pipeline_gates.apply_phase2_build_spec_defaults` and `merge_result_summaries` compare the implementation with the `build_spec`. A mismatch produces a structured rejection via `implementation_contract_issue`.

After recovery from the five errors in the parabola task, the phase 3 log shows `[REVIEW] Duration check passed: 51.4s vs target 60s`. The render passed the **60% overall threshold**. The line records the actual duration as well as the target.

![Figure 4-2. Recorded timing check and error recovery.](/blog/260721_manim_agent_04.png)

### 4.4 Recovering from errors

For reliable delivery we combined **three layers of checks with automatic repair**.

**1. Check calls before execution**

- In `PreToolUse`, `hooks.py` intercepts out-of-scope file writes, destructive operations such as `rm -rf`, attempts to cross task boundaries and reads of another task’s intermediate files.
- The hook denies the operation without a user prompt and returns structured JSON feedback to the agent.

**2. Check the render**

- At the end of phase 2B the three checks from section 3.5 produce a `blocking_issues` list.

**3. Check the contract**

- The structure check in section 4.3 rejects the implementation if it doesn’t match the plan and requests a new attempt.

**Repair**

- A blocker at any layer sends an issue list to `phase2_script_repair_prompt`. The agent revises `scene.py`, renders again and runs the three checks.
- The script, analysis reports, extracted frames and debug files all live under `backend/output/{task_id}/`. We can return to an intermediate step after a failure.

**Fallbacks**

- When the SDK occasionally omits structured output, `dispatcher.py` can still produce a `PipelineOutput` by scanning the filesystem.
- `prompt_debug.py` saves the prompt used in every phase. Together with the debug view, these files let us reconstruct the entire task.

The screenshot in section 4.3 shows both mechanisms at work. The upper half records recovery from five `[ERR]` entries. The lower half shows `[REVIEW] Duration check passed: 51.4s vs target 60s`.

### 4.5 Plugins and skills

The prompt templates, tool wrappers and quality checks described above are packaged under `plugins/manim-production/` as a replaceable plugin. Each agent skill has a `SKILL.md` with YAML front matter and optional `scripts/` and `components/` directories. The skill file supplies the model with instructions for its role.

**Eight built-in skills** live under `plugins/manim-production/skills/`.

| Skill | Responsibility | Stage |
|---|---|---|
| `scene-plan` | Turn the user’s topic into `build_spec.json` | Phase 1 |
| `scene-direction` | Set each beat’s visual pace | Phase 1 |
| `scene-build` | Draft `scene.py` from the plan | Phase 2A |
| `manim-production` | Run Manim | Phases 2B and 3 |
| `layout-safety` | Check AABB bounds | End of phase 2B |
| `render-review` | Inspect the rendered result | End of phase 3 |
| `narration-sync` | Align narration with beats | Phases 3.5 and 4 |
| `intro-outro` | Add opening and closing titles | Phase 5 |

The `components/` directory contains Python helpers shared by all eight skills, including `layouts.py`, `formula_display.py` and `text_helpers.py`. They serve as a standard library for the skills.

**Adapting the project to a new domain**

There are three levels of customization.

1. **Replace a prompt.** Copy a `plugins/manim-production/skills/<skill>/SKILL.md` file. Edit its YAML `name` and `description`, then adapt the Markdown instructions. Leave `components/` and `src/manim_agent/` alone.
2. **Add a skill.** Create a `SKILL.md` under `plugins/<domain>-production/skills/<new-skill>/`. Optionally put Python tools in `scripts/`. List the skill in the main `SKILL.md` description so the dispatcher can discover it.
3. **Replace the subject area.**
   - Remove the old `plugins/manim-production/` plugin from the adapted project.
   - Create `plugins/<domain>-production/`.
   - Keep the orchestration code, hooks, debug view and `prompt_debug.py` under `src/manim_agent/`.
   - Adapt the schema for `phase1_planning.json` to the new output.
   - Adjust the phase names in `src/manim_agent/pipeline.py`.

The point of this split is that `src/manim_agent/` handles stages, multiple agents, checks, observability and repairs. Subject knowledge belongs in `plugins/<domain>-production/`, alongside the prompts, tools and shared components. A math explainer can use `plugins/math-production/`, a history animation can use `plugins/history-production/`, and a physics demonstration can use `plugins/physics-production/`. The underlying orchestration can stay in place.

> **Why we chose the Claude Agent SDK.** The Anthropic API integration was stable in our setup and familiar to debug. It came with two costs.
>
> - **Memory.** The SDK starts a separate Claude Code process. In our runs a single task often peaked at 500 MB to 1 GB of resident memory, which is difficult on smaller deployments.
> - **Auditability.** Claude Code is closed source. We can’t fully audit the execution environment behind the agent’s code, file operations and shell commands.
>
> We relied on `PreToolUse` interception in `hooks.py` and structured-output checks in `dispatcher.py`. For tighter memory budgets or a fully inspectable execution environment, consider [AgentScope](https://github.com/agentscope-ai/agentscope), Alibaba’s Apache 2.0 project with native support for models including Qwen and DeepSeek.

---

## 5. What we fixed

Reliability improved when we broke a single LLM request into separate agent stages with checks, repairs and a complete execution record. Alongside the constraints in section 4, a list of commonly used official Manim components helped steer the model toward tested animation objects. We saw improvements in three areas.

### 5.1 Unreliable generated code

Two problems kept recurring. The model called nonexistent Manim APIs, and complicated animation logic put objects in the wrong places. Each stage now has explicit conditions for rejecting an output and trying again.

| Stage | Typical failure | Fix | Selected commits |
|---|---|---|---|
| 1. Planning | Missing fields or incorrect types | Tighten parsing of system prompt outputs and allow several repair attempts | [117df41](https://github.com/gqy20/manim-agent/commit/117df41), [d831f31](https://github.com/gqy20/manim-agent/commit/d831f31) |
| 2A. Draft | The first `scene.py` wouldn’t run | Introduce a draft stage and trigger a repair prompt on failure | [c171ef6](https://github.com/gqy20/manim-agent/commit/c171ef6), [3b49f8a](https://github.com/gqy20/manim-agent/commit/3b49f8a), [faf5b9f](https://github.com/gqy20/manim-agent/commit/faf5b9f) |
| 2B. Implementation | Incorrect beat count or missing `required_elements` from the `build_spec` | Enforce the implementation contract and retain phase 2B files | [46cdac5](https://github.com/gqy20/manim-agent/commit/46cdac5), [681ea02](https://github.com/gqy20/manim-agent/commit/681ea02), [7d57835](https://github.com/gqy20/manim-agent/commit/7d57835) |
| 3. Review | Code ran but objects overlapped or axis labels were misplaced | Make `layout-safety` automatic and require a retry on failure | [ddee769](https://github.com/gqy20/manim-agent/commit/ddee769), [3c5b817](https://github.com/gqy20/manim-agent/commit/3c5b817), [ffd3db5](https://github.com/gqy20/manim-agent/commit/ffd3db5) |

### 5.2 Cross-platform and infrastructure issues

Local Windows installations, Railway deployments and our Mac development machines each presented different problems. We fixed these at the integration points.

| Problem | Fix | Selected commits |
|---|---|---|
| Narration and images drifted apart | Normalize subtitle timestamps to beat boundaries and align voice timing with the visuals | [310fa3b](https://github.com/gqy20/manim-agent/commit/310fa3b), [888abef](https://github.com/gqy20/manim-agent/commit/888abef) |
| Windows backslashes broke FFmpeg composition | Normalize Windows paths and escape subtitle paths | [fc3eb40](https://github.com/gqy20/manim-agent/commit/fc3eb40), [6d38285](https://github.com/gqy20/manim-agent/commit/6d38285), [5ce0150](https://github.com/gqy20/manim-agent/commit/5ce0150) |
| The content analysis button on `/create` hit a timeout or parser error | Improve timeout handling, retry policy and parser tolerance | [5db4616](https://github.com/gqy20/manim-agent/commit/5db4616), [7adeaa3](https://github.com/gqy20/manim-agent/commit/7adeaa3), [56c33b3](https://github.com/gqy20/manim-agent/commit/56c33b3) |
| CRLF broke the container shell, and the image included an R2 schema module | Enforce LF endings and adjust Railway ignore rules | [96130d0](https://github.com/gqy20/manim-agent/commit/96130d0), [3d3d9ab](https://github.com/gqy20/manim-agent/commit/3d3d9ab), [21c5492](https://github.com/gqy20/manim-agent/commit/21c5492) |

### 5.3 Observability and maintenance

In a pipeline with many model calls, finding the failing step often takes longer than fixing it. We added execution traces and a way to inspect prompts and outputs after the run.

| Problem | Fix | Selected commits |
|---|---|---|
| SDK internals were hard to see | Complete the trace and span model and persist events | [b1619b1](https://github.com/gqy20/manim-agent/commit/b1619b1) |
| Debugging depended on guesswork | Add a prompt debug view and group issues into 12 categories | [9804e37](https://github.com/gqy20/manim-agent/commit/9804e37), [59b70e5](https://github.com/gqy20/manim-agent/commit/59b70e5), [e03c2a8](https://github.com/gqy20/manim-agent/commit/e03c2a8) |
| Instructions were split across comments in two languages | Package eight plugin skills and standardize pipeline prompts in Chinese | [d970a94](https://github.com/gqy20/manim-agent/commit/d970a94), [15aaa27](https://github.com/gqy20/manim-agent/commit/15aaa27) |

> See the [full commit history](https://github.com/gqy20/manim-agent/commits/master).

---

## 6. Three ideas for challenge participants

These are proposals inspired by the challenge tracks on elder care, autism and accessibility. **We haven’t built or validated them.** Each is a possible starting point for a project using open models and multiple agents. The timelines are rough estimates for a prototype.

### 6.1 Goodnight Radio — conversation for older adults living alone

- **Need.** Evenings can be lonely. Caregivers can’t always be available, and family members want to know how a parent is feeling.
- **Concept.** An evening radio companion that remembers recent events, talks with the listener and can alert a contact about a concern.
- **Four agents.**
  - A **long-term memory agent** stores recent visits, medication, mood and sleep in a vector store and timeline covering the last N days.
  - A **conversation agent** draws on that context and the listener’s mood. Its instructions discourage repetition, lecturing and pressure to go to bed.
  - A **safety agent** looks for phrases such as “I fell,” “my chest hurts” or “I don’t want to live” and can initiate a text to family or contact a community service.
  - A **daily briefing agent** turns the day’s conversation into a summary of at most 200 Chinese characters for the family the next morning.
- **Why separate them?** A conversational tone could interfere with risk assessment. Splitting the jobs lets the team test and replace each part independently.
- **Technical choices.** The proposal uses Qwen3.5-397B-A17B for long conversations and emotional cues, speech recognition for regional dialects, and text-to-speech with a choice of a gentle female voice or a slower male voice. The safety component would combine regular expressions and keywords to reduce missed signals. Family members should be able to check a summary against the original excerpt.
- **Prototype estimate.** Two to three weeks for a single-machine web app and voice input through a WeChat mini program.

### 6.2 Social Scripts — practicing everyday situations with autistic children

- **Need.** A child may want to practice buying bread, greeting another child or visiting a doctor. Parents may need help breaking the situation into manageable steps and deciding how to help next.
- **Concept.** A game with scripts the family can rehearse, review and adapt to the child.
- **Four agents.**
  - A **context agent** uses a parent’s voice notes or photos to identify the situation and the child’s current abilities.
  - A **script agent** writes five to seven steps with pictures, text and branching guidance of the form “if the child says X, try Y.”
  - A **practice agent** plays the other role on a tablet or large screen and adapts the conversation to the child’s replies.
  - A **parent coach** records progress and suggests one specific response each day, such as praising the child for asking the price independently.
- **Why separate them?** Communication styles and triggers vary. The system would track progress over time and adjust the difficulty for the day. Script writing and rehearsal can evolve independently.
- **Technical choices.** The proposal pairs Qwen3.5-397B-A17B for scripts and decisions with Qwen-VL for facial cues. Parents must be able to inspect the branching rules and intervene. The child’s conversations and images would stay on the local device with no cloud uploads.
- **Prototype estimate.** Three weeks for an end-to-end demonstration of buying bread.

### 6.3 Let Me See — accessible explanations in real time

- **Need.** People with visual impairments, older adults with low vision and people with reading difficulties may struggle to interpret menus, manuals, medical reports and bus signs quickly.
- **Concept.** Take a picture and hear a plain-language explanation.
- **Four agents.**
  - A **scene agent** uses a vision-language model to identify menus, prescriptions, manuals, signs and notices.
  - An **OCR and rewriting agent** extracts the key details and turns them into one or two spoken sentences. Users can adjust reading level and age range.
  - A **speech agent** reads the result with an open-source TTS system such as CosyVoice or ChatTTS.
  - A **follow-up agent** takes spoken questions such as “What is this medication?” or “Can I take it?” It uses structured responses and directs users to a doctor for professional advice.
- **Why separate them?** The range of visual settings and user needs makes it impractical to list every possible combination in one prompt. Separate agents can identify the object and then adapt the explanation.
- **Technical choices.** The proposal uses Qwen-VL-OCR for scene and text recognition and Qwen3.5-397B-A17B for rewriting and questions. Medical and prescription screens must state that the explanation is not professional advice. The proposed limits are 30 Chinese characters for menu text and 100 for instructions.
- **Prototype estimate.** One to two weeks for a progressive web app covering menus and manuals.

All three ideas could use the same staged work, checks, repair loop and observability as manim-agent. The [repository](https://github.com/gqy20/manim-agent) contains the source, commit history and prompts.

---

## 7. What matters for a lesson

In this project the language model interprets the material, and a program draws the lesson. A teacher can change, check and reuse the script, code and animation at every step. For education, that matters more than render speed or elaborate effects.

I hope the implementation helps challenge participants build a first AI project for public benefit and adapt the same structure to a subject they know well.
