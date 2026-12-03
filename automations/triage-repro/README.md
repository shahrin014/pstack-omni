# triage-repro

A provider-neutral pack for a two-stage maintenance line: triage one incoming report, then reproduce and optionally fix a confirmed bug. It does not depend on a named source, tracker, reporting service, repository host, or scheduler.

The pack is dormant. Its `SKILL.md` files are stage instructions, not registered slash skills. An external runner or scheduler starts each stage.

## What it does

- **Triage** reads one [normalized report event](./contracts/report-event.md), classifies it, traces the likely owner, dedupes through the optional tracker adapter, and writes one [handoff](./contracts/handoff.md).
- **Repro** accepts only a `reproduce` handoff for a bug or performance report. It reproduces the symptom twice through the [app-control adapter](./contracts/adapters.md#app-control-adapter), verifies an existing fix or attempts one bounded fix, and opens a draft pull request only after before-and-after evidence.
- Every integration is an [adapter](./contracts/adapters.md). The source, tracker, reporting, repository, and app-control adapters are replaceable.
- The [runner contract](./contracts/runner.md) defines how an external runner starts each stage. No particular runner is required.

## Set it up

1. Copy this directory into the target repository, for example at `.pstack/triage-repro/`.
2. Have a fresh agent read [`FOR_AGENTS.md`](./FOR_AGENTS.md) in the copied pack.
3. Copy [`templates/configuration.example.yaml`](./templates/configuration.example.yaml) outside the pack and fill only adapter choices. Keep secrets in the runner environment.
4. Copy [`references/feature-map.example.md`](./references/feature-map.example.md) outside the pack and complete the features repro may drive.
5. Run the offline fixture:

```bash
python3 fixtures/check.py
```

6. Start the stages with the runner. The setup skill is [`skills/setup-triage-repro/SKILL.md`](./skills/setup-triage-repro/SKILL.md).

The pack installs the same way on OpenCode and Claude Code: both read a stage `SKILL.md` file directly. No hosted automation service is required.

## Boundaries

- No stage creates a root message in the source. Replies go under the frozen root.
- Missing configuration, adapter, capability, or evidence stops the stage. It never invents a substitute.
- Repro opens draft pull requests only. It never merges or deploys.
- Configuration and credentials live outside the pack.

## Files

- [`contracts/report-event.md`](./contracts/report-event.md): the normalized report event.
- [`contracts/handoff.md`](./contracts/handoff.md): the triage-to-repro handoff.
- [`contracts/result.md`](./contracts/result.md): the repro result.
- [`contracts/adapters.md`](./contracts/adapters.md): every adapter contract.
- [`contracts/runner.md`](./contracts/runner.md): stage inputs, outputs, and exit statuses.
- [`fixtures/`](./fixtures/): credential-free examples and the offline check.
