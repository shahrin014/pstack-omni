<!-- Generated from skills/pstack-mode/references/lookups.md. Do not edit. Run `node scripts/sync-harness-docs.mjs`. -->

# Harness lookups

Skills name these two path families instead of hardcoding a harness path. Use the row for the harness in this session. The adapters link here rather than repeating the values.

## Skills roots

A skill reads and writes skills under a project root or a user root. Never edit the installed pstack copy.

| Harness | Project skills root | User skills root |
| --- | --- | --- |
| Cursor | `.cursor/skills/` | `~/.cursor/skills/` |
| OpenCode | `.opencode/skills/`, `.agents/skills/`, or `.claude/skills/` | `~/.config/opencode/skills/`, `~/.agents/skills/`, or `~/.claude/skills/` |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |

When a skill writes a project-local skill, use the first project root that exists. Create `.opencode/skills/` or `.claude/skills/` when none does.

For OpenCode's global install, the user skills root is also where pstack itself sits, so `pstack-mode/SKILL.md` is directly under it. In Cursor and Claude Code, the plugin copy holds `skills/pstack-mode/SKILL.md` instead.

## Agent roots

`setup-pstack` ensures the `pstack-omni` delegate subagent at the harness's agent root, creating the file when it is missing.

| Harness | Agent root |
| --- | --- |
| Cursor | `.cursor/agents/` (project) or `~/.cursor/agents/` (user) |
| OpenCode | `~/.config/opencode/agents/` |
| Claude Code | `.claude/agents/` (project) or `~/.claude/agents/` (user) |

## Transcripts

The active workspace's transcript is the record that harness keeps for this session. Read only that workspace's records.

| Harness | Transcript |
| --- | --- |
| Cursor | `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl`. The slug drops the leading `/` and turns each `/` into `-`, so `/Users/you/proj` becomes `Users-you-proj`. |
| Claude Code | `~/.claude/projects/<slug>/<session>.jsonl`. The slug turns each `/` and `.` into `-`, so `/Users/you/proj` becomes `-Users-you-proj`. The newest `.jsonl` directly in that folder is the current session; its `<session>/subagents/` folder holds subagent transcripts. |
| OpenCode | The session store, not a file tree. `opencode session list` lists this project's sessions newest first with their ids and titles. `opencode session export <id>` prints one session as JSON: `info` (id, title, `location.directory`, times) and `messages`, where each message has a `type` and either `text` or a `content` array of text, reasoning, and tool parts. `opencode debug paths` prints `db`, the SQLite file behind it. |

A file-based harness stores one file per chat. OpenCode stores them in a database, so use its commands instead of a folder, and skip any session whose `info.location.directory` is not the active workspace.

`worktree-audit.sh` reads a file-based transcript folder with `--transcripts <dir>` or `PSTACK_TRANSCRIPTS_DIR`. Pass the folder from this table. OpenCode has none, so its `LAST_CHAT` column stays `-`.
