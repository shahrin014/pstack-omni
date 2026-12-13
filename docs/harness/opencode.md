<!-- Generated from skills/pstack-mode/references/opencode.md. Do not edit. Run `node scripts/sync-harness-docs.mjs`. -->

# pstack in OpenCode

pstack skills describe operations rather than one tool's names. OpenCode spells those differently. Read this file once per session, then map each operation in a skill with the tables below. This map ships inside the `pstack-mode` skill, so it is pinned to the skill version that links to it; read it offline. `<pstack>` means the folder that holds `skills/` and `docs/`. If an operation has no row, drop it and say so. Never pass a field or value the schema rejects.

Checked against OpenCode v2.3.2. Read `opencode --version` first. When a row here disagrees with another harness map, this file follows the 2.3.2 schema.

## Install

The [setup guide](https://github.com/shahrin014/pstack-omni/blob/main/docs/guide/01-setup.md#install-the-plugin) has the commands. In short: install the `pstack-omni-opencode` adapter, which syncs the skills and registers the `pstack-omni` subagent. If you use the skills CLI instead, `npx skills add shahrin014/pstack-omni -a opencode -g` installs the skills globally, then copy `pstack-omni` into `~/.config/opencode/agents/`; the file already carries `mode: subagent` and no model, so the subagent inherits the session model.

## Tools

| Operation in a skill | OpenCode |
| --- | --- |
| Spawn a subagent | The `subagent` tool, naming an agent id such as `pstack-omni`. It creates a child session, runs it in the background, and returns a `sessionID`. There is no `background` field; every spawn runs in the background. Pass the returned `sessionID` to continue that child. |
| A read-only subagent | Deny `edit`, `write`, `patch`, and `shell` in that agent's `permissions`, or set them to `ask`. |
| An isolated checkout | Create a `git worktree` in the brief. OpenCode has no cloud environment. |
| Ask with structured choices | The `question` tool when the session can show it, otherwise plain text with lettered options. |
| Keep a task list | The `todowrite` tool when the scope's `opencode.json(c)` sets `experimental.todo` to true. It replaces the whole list on each call, with `content` and `status` (`pending`, `in_progress`, `completed`, `cancelled`). Otherwise keep the list in the reply and update it at each phase. `todoread` does not exist; read the last `todowrite` call to recover the list. |
| Run another pstack skill | Load it by id, as `@pstack-mode` or through the `skill` tool. Do not invent a slash command. |
| `Grep`, `Glob` | The `grep` and `glob` tools. |
| Web access | `webfetch` and `websearch`. |

## Models

| In a skill | In OpenCode |
| --- | --- |
| A role line (`feature, refactoring`, `swarm workers`, and so on) | Resolve the role's `model` through the config's `models` map to the harness's native id, append `#<level>`, and pass it as `model:` on the `subagent` call. The call wins over the agent's line. |
| A model name (Opus 5.5, Fable 5.2, Gemini 4 Neon) | The `models` entry `/setup-pstack` detected, such as `openrouter/anthropic/claude-opus-5.5`. Provider ids vary, so use the detected id instead of assuming a prefix. |
| A Cursor slug (`claude-opus-5-5-xhigh-fast`) | Never pass it to OpenCode. Resolve the family through `models` instead. |
| Cursor's `variant: fast` | OpenCode has no fast variant. Use the `#<level>` variant from the config and drop `variant`. |
| `inherit-parent` | Pass no `model` on the spawn and leave the agent's `model:` line off, so the child inherits the session model. |
| One model per panel seat | Pass each seat's resolved model on its spawn. One agent can run every seat. |
| "The harness's top reasoning level" | The highest variant your provider exposes for that model. |
| A family with no `models` entry | Not established: use the session model for that seat and say so in the verdict. Do not guess a provider id. |

The workflow skills read `~/.config/pstack/models.json` for per-role choices. `/setup-pstack` writes it, records the native id for each family in `models`, and puts the `feature, refactoring` role on the `pstack-omni` agent's `model:` line. Resolve every other role through `models` and pass it on the spawn, so a panel's seats really run on different models. A spawn's `model` wins over the agent's line, and an agent with no line inherits the session model. Only `pstack-omni` needs an agent; setup writes no role agents.

## Skills and discovery

OpenCode discovers skills from the project and user roots in the [skills lookup](lookups.md#skills-roots). `npx skills add … -a opencode -g` writes the user root.

Load a skill yourself by mentioning `@pstack-mode`. On OpenCode v2.3.2, `disable-model-invocation: true` is honored as `opencode/autoinvoke: false`: the skill leaves the model's advertised list at each step and still loads by exact ID through the `skill` tool or `@skill-id`. Every pstack skill except `setup-pstack` carries the flag, so load a routed skill by the ID that `pstack-mode` or its playbook names instead of waiting for it to appear in the list. `metadata.opencode/autoinvoke: true` opts one skill back into the list and overrides the flag. `node scripts/check-skill-flags.mjs` fails when the set changes without an update here.

Slash commands are a separate registry: `.opencode/commands/*.md` are prompt templates, not skills. A command can set `agent`, `model`, and `subagent: true`, which is the closest equivalent to a Cursor custom mode.

## Subagents

`pstack-omni` is an agent file, not a skill; the setup guide registers it. It carries `mode: subagent` and, after `/setup-pstack`, the `feature, refactoring` model on its `model:` line. The `subagent` tool has no `background` field; every child runs in the background and returns a `sessionID`. A call's `model` wins over the agent's line, and an agent with no line inherits the session model.

Only `pstack-omni` is required. Every other role is passed as a `model` on its spawn, so `/setup-pstack` writes no role agents and setup names any role whose family it could not resolve.

Its fallback skill search covers the project and user skills roots in the [skills lookup](lookups.md#skills-roots) and needs no edit. The adapter installs the file already adapted; a manual install changes only the frontmatter, never the body.

## Rules and instructions

There is no `~/.cursor/rules/` equivalent. OpenCode reads `AGENTS.md` from the project, `~/.config/opencode/AGENTS.md` globally, and any paths listed in the `instructions` array.

`/setup-pstack` writes `~/.config/pstack/models.json`, then renders. OpenCode has no rule file to write, so write one `Skipped in OpenCode: the model rule. There is no rules file to write.` line and go on. The render is the `pstack-omni` agent: check `~/.config/opencode/agents/pstack-omni.md`. If it is missing, copy the repo's `agents/pstack-omni.md` there as it is. Then set or replace the `model:` line from `feature, refactoring`, resolved through `models` with `#<level>`, or remove the line when that role is `inherit-parent`. If it exists, leave the body and only update the model line. It does not set a `default_agent`: `pstack-omni` is a `mode: subagent` delegate, so a session gets the pstack-mode style by asking for `@pstack-mode`. The other roles are passed on the spawn from the config; setup names them and any it could not resolve.

## Transcripts

OpenCode keeps sessions in its own store rather than in JSONL transcripts. The [transcript lookup](lookups.md#transcripts) names the store. In short: `opencode session list` gives this project's sessions newest first, and `opencode session export <id>` prints the whole session as JSON: `info.location.directory` names its workspace, and `messages` holds the turns, each user turn's `text` and each assistant turn's `content` parts. Read only sessions whose directory is the active workspace, and skip the current session when mining history. Do not look under another harness's project folders.

## Cursor-only features

When a step needs one, write one line, `Skipped in OpenCode: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry.

| Cursor | OpenCode |
| --- | --- |
| Bugbot | Any review bot on the PR. Triage its comments with the forge command the step gives. |
| Cursor Automations | GitHub Actions or cron calling `opencode run`. |
| Projects and cloud agents | A local `git worktree`. |
| Custom Modes | A primary agent, or repeat `@pstack-mode` on each message. |
| `/loop` | A cron or systemd timer that runs `opencode run`, or a loop inside the session. |
| Plan Mode | The built-in `plan` agent. |
| `/create-skill` | The [authoring playbook](../../skills/pstack-mode/playbooks/authoring-a-skill.md). |
| `cursor-team-kit` skills (`/deslop`, `control-*`) | Use pstack's `unslop` and `no-comments`, and drive the app with a verification skill. |
| `make-bot-ui` | A Cursor Automations extra. Skip installing it; if present, skip it with the line. It wakes a Cursor Automations Grok Bot over a webhook. |
