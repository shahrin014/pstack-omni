# AGENTS.md

Read this before changing anything. It explains what this repository is and what every upstream sync has to do.

## What this repo is

`pstack-omni` is a maintained fork of [`pstack`](https://github.com/cursor/plugins/tree/main/pstack), one plugin inside [`cursor/plugins`](https://github.com/cursor/plugins). The content was extracted with `git subtree split -P pstack`, so the history is pstack's own and none of the sibling plugins come along.

Three things are deliberately different from upstream:

1. **Names.** `poteto-mode`, `poteto-help`, and `poteto-agent` are `pstack-mode`, `pstack-help`, and `pstack-omni` here. The `pstack-` prefix keeps the fork's lineage from upstream pstack and keeps upstream's `poteto-` command names out of the install. It is not a shared namespace: pstack-claude also registers `pstack-<skill>` and `pstack:<agent>`, so installing both in one harness makes the ids ambiguous. Treat a second `pstack-` registration as an installation collision and install one project per environment. Do not restore the old names.
2. **Harness.** Upstream is written for Cursor. Here the skills target any coding agent that reads `SKILL.md` skills, with OpenCode as the primary target and Claude Code as a second adapter. Cursor-only tool names, paths, and features are moving out of the skills into the harness maps at `skills/pstack-mode/references/`; do not add new ones.
3. **Packaging.** The Cursor plugin manifest (`.cursor-plugin/`) is removed. OpenCode installs through the [pstack-omni-opencode](https://github.com/shahrin014/pstack-omni-opencode) adapter, the recommended path because it ships the skills and the subagent together. Skills otherwise install standalone with `npx skills add shahrin014/pstack-omni -a <agent>`. `agents/pstack-omni.md` is installed separately, because the skills CLI ships skills only. That file is harness-neutral: `mode: subagent`, no model, and a skill fallback that covers every supported harness. `/setup-pstack` sets the model from `~/.config/pstack/models.json`, so no install rewrites its frontmatter.

The author's name, handle, and bio stay as written (`poteto`, `https://x.com/poteto`, "at Cursor"). This is a fork, not a rebrand.

## Branch and baseline

There is one branch: `main`. The fork, the adaptations, and the docs all land here, and it is what `git clone` and `npx skills add shahrin014/pstack-omni` resolve to.

The upstream baseline is a ref, not a branch. `refs/upstream/pstack` points at a commit whose tree is `cursor/plugins`'s `pstack/` directory at the last sync, laid out at this repo's root. It is the merge base for the next sync, and it cannot be checked out or committed to by accident.

Remotes: `origin` is `shahrin014/pstack-omni`, `upstream` is `cursor/plugins`.

## Syncing upstream

Run this from the repo root. It stages upstream's changes against the baseline in one merge, with no clone, no temp directory, and no history replay:

```bash
git fetch upstream main

if [ "$(git rev-parse refs/upstream/pstack^{tree})" != "$(git rev-parse upstream/main:pstack)" ]; then
  snap=$(git commit-tree "$(git rev-parse upstream/main:pstack)" -p refs/upstream/pstack \
    -m "chore: upstream pstack snapshot @ $(git rev-parse --short upstream/main)")
  git merge --no-ff --no-commit "$snap"
fi
```

If nothing is staged, upstream has not moved. Otherwise resolve and adapt (below), then finish the merge and move the baseline:

```bash
git commit
git update-ref refs/upstream/pstack "$snap"
```

Then refresh the divergence manifest and reconcile the registry, before or after the commit:

```bash
node scripts/check-divergence.mjs --write
node scripts/check-divergence.mjs
```

`tools/forks.json` records every intentional difference from the baseline with a `kind`, the commit that introduced it (`since`), and a `why`. The generated `tools/upstream-baseline.json` holds a hash per upstream file so the check runs without the baseline ref. After the sync, add an entry for each new divergence, drop an entry whose file now matches upstream, and let the check pass.

Moving the baseline only after the adapted merge commits keeps the next sync's merge base correct. Renames are followed automatically, so an edit to a file this fork renamed lands in the renamed copy. Conflicts appear only where upstream and this fork changed the same lines: take upstream's intent into the renamed path, then re-apply the rules below.

`git subtree pull --prefix=pstack` does not apply, because the subtree sits at this repo's root. A plain `git merge upstream/main` would bring in every sibling plugin. `git merge -s subtree` cannot help either, because this history comes from a subtree split and shares no ancestors with upstream.

A fresh clone does not carry the baseline ref. Recover it from the last sync merge:

```bash
merge=$(git log --merges --grep='^chore: sync upstream pstack' -1 --format=%H)
git update-ref refs/upstream/pstack "$(git rev-parse "$merge^2^")"
```

Before any snapshot sync has happened, the baseline is the end of the imported upstream history, `3431628` in this repo.

## Adapting incoming changes (never skip)

Upstream changes arrive written for Cursor. Before committing a merge, walk this list over the diff:

1. **Tool names become operations.** No `Task`, `subagent_type`, `generalPurpose`, `readonly`, `run_in_background`, `environment: "cloud"`, `cloud_base_branch`, `file_attachments`, or `AskQuestion` in skill instructions, `agents/`, or `README.md` (TypeScript's `readonly` fields under `scripts/` are fine). Say spawn a subagent, read-only, in the background, isolated checkout, structured-choice question. Map each operation in `skills/pstack-mode/references/*.md`.
2. **Model slugs stay in `skills/setup-pstack/`.** Everywhere else uses role keys or model names (Opus 5.5, Fable 5.2, Gemini 4 Neon) and says "the harness's top reasoning level" instead of `xhigh`. The harness maps may quote a Cursor slug as the left side of a translation. The `pstack-omni` agent carries no model, so each harness sets it from `~/.config/pstack/models.json` at install.
3. **Paths get a harness-neutral home.** The model rule moved: skills read `~/.config/pstack/models.json`, and `/setup-pstack` renders it to `~/.cursor/rules/pstack-models.mdc` or `~/.claude/rules/pstack-models.md`. Two Cursor path families remain: the skills roots (`.cursor/skills/`, `~/.cursor/skills/`, `plugins/cache/`) and transcripts (`~/.cursor/projects/<slug>/agent-transcripts/`). When one moves, update every skill that reads it; until then, add no more.
4. **Cursor-only features get a capability line.** Bugbot, Automations, Projects and cloud agents, Custom Modes, and `/loop` do not exist everywhere. Keep that behaviour behind the existing `Skipped in <harness>: <step>. <reason>.` convention.
5. **Preserve what is genuinely Cursor's.** Product names, `cursor.com` and `api2.cursor.sh` URLs, `.cursor/...` paths that name real Cursor files, `endCursor` identifiers in `scripts/watch-pr/`, and the author's bio. Never blind-replace `cursor`.
6. **Docs links in skills are absolute.** Skills install outside this repo, so repo-relative links (`../../docs/guide/...`) become `https://github.com/shahrin014/pstack-omni/blob/main/...`. The exception is the harness maps: they ship inside `skills/pstack-mode/references/` and every skill links them relatively, so an install reads them offline.
7. **Update the harness maps.** Every harness-specific mapping lives in `skills/pstack-mode/references/` (`lookups.md`, `opencode.md`, `claude-code.md`), which is the copy that ships with the skill. `docs/harness/` holds a generated copy for the repo and the guide; run `node scripts/sync-harness-docs.mjs` after editing the references, and never edit `docs/harness/` by hand. When a change adds a tool-dependent step, add its row for each supported harness. Supported harnesses today: OpenCode (primary, `skills/pstack-mode/references/opencode.md`), Claude Code (`skills/pstack-mode/references/claude-code.md`), and Cursor as the upstream reference.
8. **Declare the divergence.** `tools/forks.json` is the record of every intentional difference from the baseline. A content change, an added file, or a removal with no entry fails `node scripts/check-divergence.mjs`. Add `kind`, `since`, and `why` for each one; it is what the next sync reads instead of rediscovering the edit from context.

Commit the sync and the adaptation together on `main`, with the upstream commit named in the message:

```text
chore: sync upstream pstack (<upstream sha>)

<what changed> + how it was adapted
```

Commit on `main`.

## Verify before commit

CI runs these checks plus the `watch-pr` and `statechart` suites on every pull request and on `main`; the commands below are for a local run.

```bash
# docs/harness/ must match the maps that ship in the skill
node scripts/sync-harness-docs.mjs --check

# the explicit-load flag set stays deliberate (see skills/pstack-mode/references/opencode.md)
node scripts/check-skill-flags.mjs

# every difference from upstream is declared in tools/forks.json
node scripts/check-divergence.mjs

# no upstream names, no Cursor protocol leaked into skills
# (the harness maps are the one place Cursor names belong)
git grep -nE 'poteto-(mode|agent|help)|subagent_type|generalPurpose|run_in_background|environment: "cloud"|AskQuestion|\bTask\b' -- skills agents README.md docs/guide ':!skills/pstack-mode/references'

# model slugs outside the model-config skill and the translation tables
git grep -nE 'claude-[a-z0-9]+-[0-9]|gemini-[0-9]|grok-[0-9]' -- skills ':!skills/setup-pstack' ':!skills/pstack-mode/references'
```

Both should print nothing. Then check that relative links still resolve:

```bash
python3 - <<'PY'
import re, os, glob
bad = []
for f in glob.glob('**/*.md', recursive=True):
    for m in re.finditer(r'\]\(([^)\s]+)\)', open(f, encoding='utf-8').read()):
        p = m.group(1).split('#')[0]
        if p and '://' not in p and not p.startswith('mailto:'):
            if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), p))):
                bad.append((f, p))
print(len(bad), 'broken relative links', bad[:10])
PY
```

## Conventions

- Prose is lowercase and direct, matching upstream.
- A skill is self-contained: everything it needs sits in its own folder, and paths inside it are relative to `SKILL.md`.
- Keep diffs minimal. Do not reformat lines you are not changing; that makes the next upstream merge harder.
- Bump `version` in `plugin.json` when behaviour changes.
- `LICENSE` stays MIT, and `README.md` keeps upstream's credit lines.
