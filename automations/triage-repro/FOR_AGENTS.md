# triage-repro setup intent

## What to install

Install one dormant automation pack in a target repository. The pack has two stages:

- **Triage** reads one normalized report event, classifies it, traces the likely owner, dedupes through an optional tracker, and writes one handoff.
- **Repro** accepts only a `reproduce` handoff for a bug or performance report, reproduces it through an app-control adapter, verifies or fixes it, and opens a draft pull request only after before-and-after evidence.

The pack does not depend on a named source, tracker, reporting service, repository host, or scheduler. Every integration is an adapter behind a documented contract.

## For the agent

1. Ask which repository will run the stages.
2. Treat the directory containing this `FOR_AGENTS.md` as the source pack.
3. Copy the whole pack into the target repository, for example at `.pstack/triage-repro/`.
4. Preserve destination-only files. Never delete unrelated files or overwrite user-owned configuration, feature maps, or routing maps.
5. When an existing pack-managed file differs, inspect the diff and merge without discarding local edits. If ownership is ambiguous, stop and ask.
6. Verify the destination holds `contracts/`, both stage `SKILL.md` files, `references/`, `fixtures/`, and `templates/`.
7. Read and follow the copied [setup skill](./skills/setup-triage-repro/SKILL.md) from the target repository.

## Configuration

Keep configuration, feature maps, routing maps, captures, and credentials outside the copied pack.

Name the adapters in a configuration file copied from [`templates/configuration.example.yaml`](./templates/configuration.example.yaml):

- Source adapter: required when the report comes from a provider or the stage replies. A local adapter is enough for a queued report.
- Tracker adapter: optional.
- Reporting adapter: optional.
- Repository adapter: required for repro.
- App-control adapter: required for repro.

Do not put a token, cookie, password, private key, or credential-bearing endpoint in the pack, a prompt, a report event, a handoff, an artifact, or source control. The runner supplies secrets through its environment.

If the source adapter cannot read a parent and reply under it, stop the install. If the repository or app-control adapter is absent, triage can still run, but repro must stay disabled and report `blocked`.

## Runner

The pack does not create a hosted automation. Point an external runner or scheduler at the two stages. A cron job, systemd timer, CI workflow, local queue, or person running one command all work.

The runner must:

- Pass one report event to triage.
- Pass only a `reproduce` handoff to repro.
- Keep the event, handoff, result, and artifacts outside the repository.
- Provide adapter credentials through the environment.
- Stop on a fail-closed exit instead of retrying it.

Read [`contracts/runner.md`](./contracts/runner.md) for the inputs, outputs, and exit statuses. OpenCode and Claude Code both start a stage by reading its `SKILL.md` file directly.

## Verify before enabling

Run:

```bash
python3 fixtures/check.py
```

The check runs a local triage over the example event, compares its handoff to the example, and validates the result against the contracts. It needs no credentials and no network.

Then send one harmless report through the line in a test source and a disposable checkout. Confirm that the verdict is a reply under the root, the handoff copies the coordinates verbatim, missing app-control capability produces `blocked`, and a draft pull request appears only after before-and-after evidence.

Do not merge, deploy, or open a root source message from any stage.
