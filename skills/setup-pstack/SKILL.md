---
name: setup-pstack
description: Configure which models pstack uses per role and at what reasoning budget. Detects your available models, writes one config, and renders it into the rule or agents your harness reads. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

Write `~/.config/pstack/models.json`, the one place pstack's per-role models live. Then ensure the harness's `pstack-omni` agent exists, set its model line, and render the rule the harness reads if it reads one. Every other pstack skill names a role, never a model. The [harness doc](../pstack-mode/references/lookups.md) for this session spells the paths and the model spelling.

## The config

One entry per role. An entry is a model plus its reasoning level, `inherit-parent` for the session's model, or a list of entries for a panel. A model is a family, not a slug, so the renderer owns the spelling. `models` maps a family to the harness's native id and is present only where the harness selects a model per spawn; the ids below show the shape, and `/setup-pstack` fills in the ones it detected. `variant` is Cursor's fast slug, so a harness with no fast variant drops it.

```json
{
  "version": 1,
  "budget": "large",
  "models": {
    "claude-opus-5-5": "openrouter/anthropic/claude-opus-5.5",
    "claude-fable-5-2": "openrouter/anthropic/claude-fable-5.2",
    "gemini-4-neon": "openrouter/google/gemini-4-neon"
  },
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

That block is the `large` defaults; the `models` ids show the shape, not a required provider. `variant` is `fast` only for a model that has a fast variant.

## Where it is read

The config is the only artifact pstack writes. The [harness doc](../pstack-mode/references/lookups.md) for this session spells where the rendered artifacts go and how a model is spelled there. Every harness reads the `pstack-omni` subagent; some also load a rule file with one line per role. The `pstack-omni` agent's `model:` line carries the `feature, refactoring` role and is the default when a spawn passes no model. Every other role reaches its spawn one of two ways: a harness with a rule reads the role line, and a harness with no rule file that selects a model per spawn reads the role from the config and passes it on the call. On that harness, also record the harness's native id for each family in `models`, because a family name is not a valid id there. No role falls back silently: if a role has neither a rule line nor a resolved native id, setup marks it not established in its report.

## Steps

### 1. Detect available models

Enumerate the models and reasoning levels this harness accepts for a subagent or an agent. That is the dependable source. If the harness also exposes a models API or CLI that lists the user's entitled models, prefer it for completeness. If you cannot detect any, ask the user to paste the models they have access to. Never write a real model you have not confirmed is available. `inherit-parent` is always valid even though it is not a detected model. When the harness has no rule file and selects a model per spawn, also record its native id for each family; a family name such as `claude-opus-5-5` is portable, while the provider id is not.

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

Write `~/.config/pstack/models.json` with `version`, the chosen `budget`, one entry per role, and, on a harness with no rule file that selects a model per spawn, `models` mapping each family to the id step 1 detected. Overwrite the whole file so re-runs stay idempotent. Shape:

```json
{
  "version": 1,
  "budget": "large",
  "models": {
    "claude-opus-5-5": "openrouter/anthropic/claude-opus-5.5",
    "claude-fable-5-2": "openrouter/anthropic/claude-fable-5.2",
    "gemini-4-neon": "openrouter/google/gemini-4-neon"
  },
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

### 6. Ensure the pstack-omni agent, then render

**Refuse a second `pstack-` install.** The skill and agent roots can hold another project that uses the same prefix, such as pstack-claude, which registers `pstack-<skill>` and `pstack:<agent>`. This fork's only `pstack-` ids are `pstack-mode`, `pstack-help`, and the `pstack-omni` agent; its other skills use plain names. List the harness's skill and agent roots from the [harness doc](../pstack-mode/references/lookups.md). If a root holds any other `pstack-` id, stop, name the id and path, and tell the user to uninstall one project before rerunning. Do not overwrite or delete it.

Write the artifacts this harness reads from the config. They are generated, so a change made here is lost on the next run; edit the config instead. The [harness doc](../pstack-mode/references/lookups.md) for this session names the agent root, the rule path, the model spelling, and what this harness skips; follow it.

**Ensure the pstack-omni agent.** The repo ships this delegate as `agents/pstack-omni.md`. Check the harness's agent root for `pstack-omni.md`. If it is missing, copy it there from the repo as it is; the file is harness-neutral and needs no frontmatter rewrite. If it exists, leave the body alone. Then set or replace the `model:` line on that file from `feature, refactoring`, or remove the line when that role is `inherit-parent`. Say which file you created and which you left. On a harness with no rule file that selects a model per spawn, say that no role agents are needed and name the roles that use that path. On every harness, name each role whose family has no `models` entry and no rule line as not established, and use the session model for it. Do not set a `default_agent`: `pstack-omni` is a delegate, so it cannot be the default agent; a session gets the pstack-mode style by asking for `@pstack-mode`.

**Render the rule.** A harness that loads a rule file every session renders it from the config: the comment lines, a `# budget` line with the chosen label and the level that label names, and one line per role in that harness's spelling, each list comma-separated, `inherit-parent` as written. Overwrite the whole file. A harness that reads agent models instead writes no rule; say so, and name the roles that reach their spawn from the config and any family it could not resolve.

### 7. Confirm

Tell the user the config was written and which artifacts this harness now reads. Say that the rendered rule or agents apply to new sessions, and that most harnesses reload config on save. Name the roles that are passed per spawn and any role marked not established. Re-running this skill updates both. A session gets the pstack-mode style by asking for `@pstack-mode`.

### 8. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

### 9. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, invoke `/create-formal-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.
