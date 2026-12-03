---
name: setup-triage-repro
description: Install and configure the provider-neutral triage and repro pack for one repository. Use when adopting the pack, changing an adapter, or checking that a runner can start each stage.
disable-model-invocation: true
---

# Set up triage-repro

Install one dormant automation pack. The pack does not depend on a named source, tracker, reporting service, or runner. Its stages are instructions that a runner starts; they are not registered skills.

Ask for the target repository before copying anything.

## 1. Copy the pack

Treat the directory containing this `SKILL.md` as the source pack root. Copy the whole pack into the target repository, for example at `.pstack/triage-repro/`.

1. Create the destination when it is absent.
2. Copy every pack file to the same relative path.
3. Preserve destination-only files. Never delete unrelated files during install or refresh.
4. Keep configuration, feature maps, routing maps, and credentials outside the pack. Never overwrite them.
5. When an existing pack-managed file differs, inspect the diff and merge without discarding local edits. If ownership is ambiguous, stop and ask.
6. Verify the destination holds `contracts/`, both stage `SKILL.md` files, `references/`, `fixtures/`, and `templates/`.

Do not add the pack to a plugin manifest. The stages are read directly by path.

## 2. Choose the adapters

Read the [adapter contracts](../../contracts/adapters.md) with the user. Fill these slots:

- Source adapter: required when the report comes from a provider or the stage replies. A local adapter is enough for a queued report.
- Tracker adapter: optional.
- Reporting adapter: optional.
- Repository adapter: required for repro.
- App-control adapter: required for repro.

Each adapter can be an MCP server, a CLI, a small HTTP wrapper, or a script. Prefer an adapter the user already runs. Do not invent an integration or a credential.

If the source adapter cannot read a parent and reply under it, stop the install. Triage cannot run safely.

If the tracker is absent, triage still classifies and hands off with `tracker.action: none`. If the repository or app-control adapter is absent, triage can still run, but repro stays disabled and must report `blocked`.

## 3. Fill the configuration outside the pack

Copy [`templates/configuration.example.yaml`](../../templates/configuration.example.yaml) to a path outside the copied pack, for example `.pstack/triage-repro.yaml`, and fill only non-secret adapter choices and budgets.

Keep these out of the file and out of source control:

- API tokens, bot tokens, cookies, and private keys.
- Adapter endpoints that embed a credential.
- Report text, attachments, captures, and logs.

Name the environment variables the runner must provide. The pack and its examples never hold a secret value.

The configuration must name:

- The source, tracker, reporting, repository, and app-control adapters.
- The repository URL and default branch.
- The app-control skill or adapter and the completed feature-map path.
- The marker strings and status strings.
- The stage budgets and the artifact retention window.

## 4. Fill the feature map

Copy [`references/feature-map.example.md`](../../references/feature-map.example.md) outside the pack and complete one section for every user-facing feature repro may drive.

Keep the map at the user point of view. Name how a user reaches the feature, the adapter actions that drive it, stable selectors, states to exercise, preconditions, evidence, and known dead ends. Do not freeze implementation details or current code paths.

If the map is incomplete for the reported feature, repro must stop with `blocked`. Do not invent a path or selector.

## 5. Install the runner

The pack does not create a hosted automation. Point an external runner or scheduler at the two stages. The [runner contract](../../contracts/runner.md) defines the inputs, outputs, and exit statuses.

For OpenCode, the runner can start `opencode run` with a prompt that names the copied pack and the configuration. For Claude Code, it can start `claude -p` with the same prompt shape. A cron job, systemd timer, CI workflow, queue, or person running one command all work.

The runner must:

- Pass one report event to triage.
- Pass only a `reproduce` handoff to repro.
- Keep event, handoff, result, and artifacts outside the repository.
- Provide adapter credentials through the environment.
- Stop on a fail-closed exit instead of retrying it.

## 6. Check the offline fixture

Run:

```bash
python3 fixtures/check.py
```

The check runs a local triage over the example event, compares its handoff to the example, and validates the repro result against the contracts. It needs no credentials and no network. Do not enable the runner until it passes.

## 7. Test the line once

Use a harmless report in a test source and a disposable repository checkout.

Verify:

1. Triage reads the report and freezes the coordinates.
2. The verdict is one reply under the root, never a root message.
3. The handoff copies the coordinates verbatim and names one classification.
4. Repro rejects a `stop` or `human` handoff without repro.
5. Missing app-control capability produces `blocked`, not invented evidence.
6. A confirmed repro captures before evidence twice.
7. A draft pull request appears only after before-and-after evidence and required checks.
8. No stage merges or deploys.

If any check fails, keep the runner disabled and report the failure. Do not loosen a gate to make the test pass.

## 8. Refresh and upgrade

On a later pack update, merge the new pack into the destination with the same rules. Review every source-managed diff, preserve destination-only files, and leave configuration and feature maps outside the pack.

Re-run the fixture and the single-report test after an update. A changed contract is a breaking change; do not mix an old runner with a new contract without checking both stages.
