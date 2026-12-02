---
name: setup-pstack
description: Configure which models pstack uses per role and at what reasoning budget. Detects your available models, writes one config, and renders it into the rule or agents your harness reads. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

Write `~/.config/pstack/models.json`, the one place pstack's per-role models live. Then render it into what this harness reads: a Cursor rule, a Claude Code rule, or OpenCode agent files. Every other pstack skill names a role, never a model.

## The config

One entry per role. An entry is a model plus its reasoning level, `inherit-parent` for the session's model, or a list of entries for a panel. A model is a family, not a slug, so the renderer owns the spelling.

```json
{
  "version": 1,
  "budget": "large",
  "roles": {
    "feature, refactoring": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "bug-fix": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "perf-issue": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "hillclimb": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "judgment and prose": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "arena runners": [
      { "model": "claude-fable-5-2", "level": "high" },
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ],
    "arena cross-judge pool": [
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ],
    "swarm workers": { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
    "interrogate reviewers": [
      { "model": "claude-fable-5-2", "level": "high" },
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ]
  }
}
```

That block is the `large` defaults. `variant` is `fast` only for a model that has a fast variant.

## Where it is read

| Harness | Setup also writes | A model is spelled |
| --- | --- | --- |
| Cursor | `~/.cursor/rules/pstack-models.mdc`, always applied | `<model>-<level>[-fast]` |
| Claude Code | `~/.claude/rules/pstack-models.md`, loaded every session | `<opus\|sonnet\|haiku\|fable> <level>`, and a non-Claude model becomes `inherit-parent` |
| OpenCode | `model:` on `~/.config/opencode/agents/pslim.md` from `judgment and prose`, and on `pslim-agent.md` from `feature, refactoring` | `provider/model#variant` |

On OpenCode the other roles have no agent to hold them, so they stay in the config and setup names them in its report. Runtime skills take the model from the agent they spawn, so they pass none.

## Steps

### 1. Detect available models

Enumerate the models and reasoning levels this harness accepts for a subagent or an agent. That is the dependable source. If the harness also exposes a models API or CLI that lists the user's entitled models, prefer it for completeness. If you cannot detect any, ask the user to paste the models they have access to. Never write a real model you have not confirmed is available. `inherit-parent` is always valid even though it is not a detected model.

### 2. Load current state

If `~/.config/pstack/models.json` exists, read it and treat its `budget` and its roles as the current choices. Otherwise, if a rule exists at `~/.cursor/rules/pstack-models.mdc` or `~/.claude/rules/pstack-models.md`, convert each role line to a config entry, read `auto` as `inherit-parent`, and tell the user which file you migrated. Otherwise start from the defaults above. A role that is not one of the roles above is unknown to this version. Drop it and say which.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Prefer a structured-choice question over free text. Offer these three options with these exact labels, and name the current budget when the config records one. With no config, say that `large` matches the skill defaults.

- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`

**(b) Apply it.** Build the working table from the defaults, and on a re-run keep any role you changed by family, list, or alias. Families are the ones Phase A of the **arena** skill defines, so Fable is its own family. Each role has a target level, which is its default's level moved by the budget. `large` keeps it, `medium` lowers it one step, and `small` lowers it two steps, on the ladder `xhigh` > `high` > `medium` > `low`. No role runs above `xhigh`, and a target at the bottom of the ladder stays there. Most defaults are at `xhigh`, and each budget label names where those land. Set every entry in the role, panel entries included, to the role's target. If the result is not a detected model, use the same family's detected model at the highest level at or below the target, else mark the entry as needing a choice. `inherit-parent` does not change.

**(c) Show the roles and confirm.** Show every role with its model, marking any real model not in the detected set as needing a choice. Also list each line step 2 dropped. Ask whether to accept as-is or change specific roles, offering the detected models at `xhigh` or below plus `inherit-parent` (this role runs on the parent chat model, which is how Auto users stay on Auto) as the options. Prefer a structured-choice question over free text. For panel roles (arena runners, interrogate reviewers) the value is a list, and one subagent runs per entry, so the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge. It tries only values from a vendor other than the parent's, in list order, so order it by preference. Fable and the other Claude models are one vendor. An `inherit-parent` value never judges. `swarm workers` is the default model for every worker unless a race or comparison assigns another model per arm.

### 4. Validate

Every real model written must be in the detected set and at `xhigh` or below. `inherit-parent` always passes. If a chosen model is not available, stop and ask again.

### 5. Write the config

Write `~/.config/pstack/models.json` with `version`, the chosen `budget`, and one entry per role, using the same role labels pslim-mode uses. Overwrite the whole file so re-runs stay idempotent. Shape:

```json
{
  "version": 1,
  "budget": "large",
  "roles": {
    "feature, refactoring": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "bug-fix": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "perf-issue": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "hillclimb": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "judgment and prose": { "model": "claude-opus-5-5", "level": "xhigh", "variant": "fast" },
    "arena runners": [
      { "model": "claude-fable-5-2", "level": "high" },
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ],
    "arena cross-judge pool": [
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ],
    "swarm workers": { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
    "interrogate reviewers": [
      { "model": "claude-fable-5-2", "level": "high" },
      { "model": "claude-opus-5-5", "level": "high", "variant": "fast" },
      { "model": "gemini-4-neon", "level": "xhigh" }
    ]
  }
}
```

### 6. Render it

Write the artifact this harness reads from the config. It is generated, so a change made here is lost on the next run; edit the config instead.

**Cursor.** Write `~/.cursor/rules/pstack-models.mdc` with `alwaysApply: true`, a `# budget` line with the chosen label and the level that label names, and one line per role. Spell each entry as `<model>-<level>[-fast]`, each list comma-separated, and `inherit-parent` as written. Shape:

```
---
description: pstack per-role model choices (overrides skill defaults)
alwaysApply: true
---
# Generated by /setup-pstack from ~/.config/pstack/models.json. Edit that file and rerun; do not edit this one.
# `inherit-parent` as a value: the role runs on the parent chat model (omit the subagent model and spawn a general worker). Alias entries in a panel list still count toward its fan-out.
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
bug-fix: claude-opus-5-5-xhigh-fast
perf-issue: claude-opus-5-5-xhigh-fast
hillclimb: claude-opus-5-5-xhigh-fast
judgment and prose: claude-opus-5-5-xhigh-fast
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
swarm workers: claude-opus-5-5-high-fast
interrogate reviewers: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

**Claude Code.** Write `~/.claude/rules/pstack-models.md` with no frontmatter, the comment lines, the `# budget` line, and one line per role. Spell a Claude family as `opus`, `sonnet`, `haiku`, or `fable`, followed by its level. A non-Claude model becomes `inherit-parent`, so the role runs on the session model. Shape:

```
# Generated by /setup-pstack from ~/.config/pstack/models.json. Edit that file and rerun; do not edit this one.
# `inherit-parent` as a value: the role runs on the parent chat model (omit the subagent model and spawn a general worker). Alias entries in a panel list still count toward its fan-out.
# budget: large (xhigh)
feature, refactoring: opus xhigh
bug-fix: opus xhigh
perf-issue: opus xhigh
hillclimb: opus xhigh
judgment and prose: opus xhigh
arena runners: fable high, opus high, inherit-parent
arena cross-judge pool: opus high, inherit-parent
swarm workers: opus high
interrogate reviewers: fable high, opus high, inherit-parent
```

**OpenCode.** Resolve each rendered model to `provider/model` from the detected set. Append `#<level>` where the model exposes levels, and keep `variant: fast` only when the detected id carries it; otherwise drop it. If two providers offer the same model, ask. Then write `~/.config/opencode/agents/pslim.md`, creating `agents/` if it is missing, with `model:` from `judgment and prose` and the body below. Set or replace the `model:` line on `~/.config/opencode/agents/pslim-agent.md` from `feature, refactoring`, or remove the line when that role is `inherit-parent`. Skip that file when it is missing, and say so. Then edit `~/.config/opencode/opencode.jsonc`, or `opencode.json` beside it, adding or replacing the top-level `"default_agent": "pslim"` entry while keeping `$schema`, every other key, and any comments. If neither file exists, create `opencode.jsonc` with only `$schema` and `default_agent`. The other roles have no agent, so they stay in the config; name them in the report.

```markdown
---
description: pslim's agent style: concise, detailed responses, deliberate subagents, unslopped prose, simple code, and verified work.
mode: primary
model: <provider>/<model>#<level>
---

Load the `pslim-mode` skill by its id, `pslim-mode`, before answering the first message, and follow it for the whole session. It is hidden from the advertised skill list, so the `skill` tool may not offer it; if the id does not load, read `pslim-mode/SKILL.md` under `~/.config/opencode/skills/`, or under the project's `.agents/skills/` for a project install, and treat it as loaded.

Restate the user's goal and the smallest change that meets it, then proceed. Name each principle that shaped a decision and the choice it changed.
```

Skipped in Cursor: render OpenCode agents. Cursor reads the rule. Skipped in Claude Code: render OpenCode agents. Claude Code reads the rule. Skipped in OpenCode: render a rule file. OpenCode reads agent models.

### 7. Confirm

Tell the user the config was written and which artifact this harness now reads. Say that the rendered rule or agents apply to new sessions, and that OpenCode reloads config on save. Re-running this skill updates both. A session that already stored another agent keeps it; there, pick `pslim` from the agent list or ask for `@pslim-mode`.

### 8. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

### 9. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, invoke `/create-formal-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.
