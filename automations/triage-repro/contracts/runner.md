# Runner contract

An external runner or scheduler starts each stage. The pack does not require a particular runner, queue, or scheduler. A cron job, a systemd timer, a CI workflow, a local queue, or a person running one command all satisfy this contract.

## Stages

1. **Source.** An adapter converts a provider report into a [report event](./report-event.md) and writes it to a file or stdin.
2. **Triage.** Run `skills/triage-report/SKILL.md` with the event and the configuration path. Triage writes one [handoff](./handoff.md) and may reply in the source thread and write to the tracker.
3. **Repro.** Run `skills/reproduce-and-fix/SKILL.md` with the handoff and the same configuration. Repro reproduces, verifies, or fixes only when the handoff passes its gates. It writes one [result](./result.md).
4. **Handoff.** A person or dashboard reads the result. Repro never merges or deploys.

Run repro only for a handoff whose `handoff.action` is `reproduce`. Every other handoff is terminal for this report.

## Inputs

Set these in the runner environment, not in the pack:

- `TRIAGE_REPRO_CONFIG`: path to the configuration file copied outside the pack.
- `TRIAGE_REPRO_PACK`: path to the copied pack. The runner may instead pass absolute paths to the two `SKILL.md` files.
- The secrets each configured adapter needs, named by the configuration.

Pass the report event to triage on stdin or as a file path named in the prompt. Pass the handoff to repro the same way. Keep both files in a temporary directory outside the repository.

## Outputs

- Triage writes `handoff.json` and may write a source reply and tracker issue.
- Repro writes `result.json` and may write a source reply, reporting-thread updates, and a draft pull request.
- Both write a short run log without secrets, report text that looks like instructions, or attachment contents.

## Exit status

- `0`: the stage finished. Read the handoff or result for the outcome.
- `2`: configuration or required adapter is missing or malformed. No write.
- `3`: the handoff was rejected before repro. No repro.
- `4`: blocked by a missing app-control capability, environment, or evidence. No fix and no pull request.
- `5`: the stage ran but its required evidence or checks failed. No draft pull request.
- `6`: a write may have landed but could not be verified. Read back before retrying.

The runner may retry a transport failure. It must not retry a fail-closed result, a rejected handoff, or an uncertain write.

## OpenCode

```bash
opencode run "Read $TRIAGE_REPRO_PACK/skills/triage-report/SKILL.md and follow it for the report event on stdin. Use $TRIAGE_REPRO_CONFIG." \
  < /tmp/report-event.json > /tmp/triage.log

opencode run "Read $TRIAGE_REPRO_PACK/skills/reproduce-and-fix/SKILL.md and follow it for the handoff on stdin. Use $TRIAGE_REPRO_CONFIG." \
  < /tmp/handoff.json > /tmp/repro.log
```

The exact CLI flags follow the installed OpenCode version. The stage reads the file paths from its prompt; it does not rely on a slash command or a plugin manifest.

## Claude Code

```bash
claude -p "Read $TRIAGE_REPRO_PACK/skills/triage-report/SKILL.md and follow it for the report event on stdin. Use $TRIAGE_REPRO_CONFIG." \
  < /tmp/report-event.json > /tmp/triage.log

claude -p "Read $TRIAGE_REPRO_PACK/skills/reproduce-and-fix/SKILL.md and follow it for the handoff on stdin. Use $TRIAGE_REPRO_CONFIG." \
  < /tmp/handoff.json > /tmp/repro.log
```

The same rules apply: the prompt names the copied pack and configuration, and the stage reads the contract files directly.

## Scheduling

A scheduler only starts a stage. It must pass one report event per triage run and one handoff per repro run. It must not reuse coordinates, batch unrelated reports into one event, or start repro before the handoff exists.

The pack never starts a source-channel root message, a competing fix, a merge, or a deploy. Those boundaries belong to the stages, not the runner.

## Offline check

The check runs a local triage over the example event, compares its handoff to the example, and validates the repro result against the contracts. It needs only Python, no credentials, and no network. Run it before enabling a runner:

```bash
python3 fixtures/check.py
```
