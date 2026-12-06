<!-- Generated from skills/pstack-mode/references/claude-code.md. Do not edit. Run `node scripts/sync-harness-docs.mjs`. -->

# pstack in Claude Code

pstack skills describe operations rather than one tool's names: spawn a subagent, ask with structured choices, keep a task list. Claude Code spells those differently, and older copies of a skill may still use the Cursor names on the left. Read this file once per session, then map each operation in a skill with the tables below. This map ships inside the `pstack-mode` skill, so it is pinned to the skill version that links to it; read it offline. `<pstack>` means the folder that holds `skills/` and `docs/`. If an operation or field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Claude Code |
| --- | --- |
| `Task` | `Agent` |
| `AskQuestion` | `AskUserQuestion`. In `-p` mode it is absent, so ask in plain text. |
| Open a todolist, or copy steps into the todolist tool | Use `TodoWrite` if the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. The `Skill` tool refuses most pstack skills. When you tell the user to type it, write `/<name>`. |
| `Grep`, `Glob` | `Bash` with `rg` when the session has no `Grep` or `Glob`. |

## Subagent fields

| Cursor | Claude Code |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent_type: "general-purpose"` |
| `pstack-omni`, `comment-sicko` | `pstack-omni`, `comment-sicko`. The skills cli installs agents directly under `~/.claude/agents/`, so no plugin prefix applies. |
| The `model:` line in `pstack-omni`'s file | It holds a Cursor slug. Pass `model` and `effort` on every `Agent` call that spawns `pstack-omni`, mapped with the Models table, so that slug never reaches the API. |
| `readonly: true` | `subagent_type: "Explore"`. It keeps `Bash`, so the brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | `general-purpose`. It keeps the session's MCP servers. |
| `environment: "cloud"` | `isolation: "worktree"`. Name the branch or commit the worker checks out. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | Omit. Subagents run in the background by default and notify you when they finish. |
| `resume` | Spawn a new agent and paste the earlier result into its brief. |
| `file_attachments` | List the paths in the brief. |

## Models

| Cursor | Claude Code |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`, such as `claude-opus-5-5-xhigh` | `model: "opus"` and `effort: "xhigh"`. `model` takes only `opus`, `sonnet`, `haiku`, `fable`. Drop `-fast`. |
| A `gemini-*` or other non-Claude slug | Omit `model` so the agent runs on the session model, and say so. |
| `inherit-parent` | Omit `model`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md`, rendered from `~/.config/pstack/models.json`. Claude Code loads it into every new session, so its role lines are already in context. If they are not, read the file. If the file or the role's line is missing, the role runs on the session model. |
| A role value `<model> <effort>`, such as `opus high` | `model: "opus"` and `effort: "high"`. |

## setup-pstack

Claude Code loads every `.md` file in `~/.claude/rules/` into each new session, and reads subagent files from `~/.claude/agents/` (user) or `.claude/agents/` (project). Follow the skill's steps with these changes:

- Detect. The detected models are the `model` values that the `Agent` tool schema lists, each with an effort from its `effort` values. Write a real model as `<model> <effort>`, such as `opus xhigh`. The effort is the last token, so the budget step works as written.
- Ensure the pstack-omni agent. Check `~/.claude/agents/pstack-omni.md`. If it is missing, copy the repo's `agents/pstack-omni.md` there as it is; it has no model, so add `model: <family>` and `effort: <level>` from the `feature, refactoring` role, or omit both when that role is `inherit-parent`. If it exists, leave the body and only update the `model:` and `effort:` lines. The rest of the roles ride in the rule below.
- Render. Write the config first, then render `~/.claude/rules/pstack-models.md` from it with no frontmatter, the comment lines, the `# budget` line, and one line per role. Map each entry with the rows above: a Claude family becomes `opus`, `sonnet`, `haiku`, or `fable` followed by its level, and a non-Claude model becomes `inherit-parent`. Overwrite the whole file. Never put the role lines in `CLAUDE.md` or `AGENTS.md`.

## Paths

The [lookups](lookups.md) page holds the skills roots and transcripts. Use its Claude Code row. This table maps the other Cursor path families.

| Cursor | Claude Code |
| --- | --- |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.claude/plugins/`, `.claude-plugin/plugin.json` |
| `.cursor/rules/*.mdc`, always-applied rules | `CLAUDE.md`, or `AGENTS.md` when no `CLAUDE.md` exists. Claude Code never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/shahrin014/pstack-omni/blob/main/<path>` | `<pstack>/<path>` when that file exists. The install ships the skills, `docs/guide/`, and `README.md`. Read the local copy and never fetch it. Give the user the URL when they need a link. |

## Cursor-only features

Claude Code has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in Claude Code: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Claude Code |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| `make-bot-ui`, `automate-me`, `recall`, `reflect` | Cursor extras. Skip installing them; if present, skip each with the line. They read Cursor transcripts, write under `.cursor/skills/`, or need Cursor Automations. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
