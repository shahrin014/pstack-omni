<!-- Generated from skills/pstack-mode/references/opencode.md. Do not edit. Run `node scripts/sync-harness-docs.mjs`. -->

# pstack in OpenCode

pstack skills describe operations rather than one tool's names. OpenCode spells those differently. Read this file once per session, then map each operation in a skill with the tables below. This map ships inside the `pstack-mode` skill, so it is pinned to the skill version that links to it; read it offline. `<pstack>` means the folder that holds `skills/` and `docs/`. If an operation has no row, drop it and say so. Never pass a field or value the schema rejects.

## Install

The [setup guide](https://github.com/shahrin014/pstack-omni/blob/main/docs/guide/01-setup.md#install-the-plugin) has the commands. In short: install the `pstack-omni-opencode` adapter, which syncs the skills and registers the `pstack-omni` subagent. If you use the skills CLI instead, `npx skills add shahrin014/pstack-omni -a opencode -g` installs the skills globally, then copy `pstack-omni` into `~/.config/opencode/agents/`; the file already carries `mode: subagent` and no model, so the subagent inherits the session model.

## Tools

| Operation in a skill | OpenCode |
| --- | --- |
| Spawn a subagent | The `subagent` tool, naming an agent id such as `pstack-omni`. Subagents are child sessions and always run in the background. |
| A read-only subagent | Deny `edit` and `shell` in that agent's `permissions`, or set them to `ask`. |
| An isolated checkout | Create a `git worktree` in the brief. OpenCode has no cloud environment. |
| Ask with structured choices | The session's question tool when it has one, otherwise plain text with lettered options. |
| Keep a task list | Keep it in the reply and update it at each phase. There is no todo tool to call. |
| Run another pstack skill | Load it by id, as `@pstack-mode` or through the `skill` tool. Do not invent a slash command. |
| `Grep`, `Glob` | The `grep` and `glob` tools. |
| Web access | `webfetch` and `websearch`. |

## Models

| In a skill | In OpenCode |
| --- | --- |
| A role line (`feature, refactoring`, `swarm workers`, and so on) | The `model:` line on the agent that runs that role. |
| A model name (Opus 5.5, Fable 5.2, Gemini 4 Neon) | The provider's id for it, `provider/model`, with `#variant` where it exposes reasoning levels, such as `anthropic/claude-opus-5-5#xhigh`. |
| A Cursor slug (`claude-opus-5-5-xhigh-fast`) | Never pass it to OpenCode. Translate it to the provider id and variant, or omit the model. |
| `inherit-parent` | Omit `model`, so the agent inherits the session model. |
| One model per panel seat | One agent per model. The spawn names an agent, not a model, so a three-model panel needs three agents. |
| "The harness's top reasoning level" | The highest variant your provider exposes for that model. |

The workflow skills read `~/.config/pstack/models.json` for per-role choices. `/setup-pstack` writes it, then puts the roles that have an agent on that agent's `model:` line. The rest stay in the config, and the skill names them in its report. A role with no entry runs on the session model.

## Skills and discovery

OpenCode discovers skills from the project and user roots in the [skills lookup](lookups.md#skills-roots). `npx skills add … -a opencode -g` writes the user root.

Load a skill yourself by mentioning `@pstack-mode`. `disable-model-invocation: true` is honored, so pstack's mode and help skills stay out of the model's advertised list but still load by id.

Slash commands are a separate registry: `.opencode/commands/*.md` are prompt templates, not skills. A command can set `agent`, `model`, and `subagent: true`, which is the closest equivalent to a Cursor custom mode.

## Subagents

`pstack-omni` is an agent file, not a skill; the setup guide registers it. It already carries `mode: subagent` and no model, so background is the default and the model comes from its own `model:` line or the session.

Its fallback skill search covers the project and user skills roots in the [skills lookup](lookups.md#skills-roots) and needs no edit. The adapter installs the file already adapted; a manual install changes only the frontmatter, never the body.

## Rules and instructions

There is no `~/.cursor/rules/` equivalent. OpenCode reads `AGENTS.md` from the project, `~/.config/opencode/AGENTS.md` globally, and any paths listed in the `instructions` array.

`/setup-pstack` writes `~/.config/pstack/models.json`, then renders. OpenCode has no rule file to write, so write one `Skipped in OpenCode: the model rule. There is no rules file to write.` line and go on. The render is the `pstack-omni` agent: check `~/.config/opencode/agents/pstack-omni.md`. If it is missing, copy the repo's `agents/pstack-omni.md` there as it is. Then set or replace the `model:` line from `feature, refactoring`, or remove the line when that role is `inherit-parent`. If it exists, leave the body and only update the model line. It does not set a `default_agent`: `pstack-omni` is a `mode: subagent` delegate, so a session gets the pstack-mode style by asking for `@pstack-mode`. The other roles have no agent, so they stay in the config.

## Transcripts

OpenCode keeps sessions in its own store rather than in JSONL transcripts. The [transcript lookup](lookups.md#transcripts) names how to read it. Do not look under another harness's project folders.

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
| `make-bot-ui`, `automate-me`, `recall`, `reflect` | Cursor extras. Skip installing them; if present, skip each with the line. They read Cursor transcripts, write under `.cursor/skills/`, or need Cursor Automations. |
