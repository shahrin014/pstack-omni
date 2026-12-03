---
name: reproduce-and-fix
description: Reproduce one triaged bug through a configured app-control adapter, verify an existing fix, and open a bounded draft pull request only after before-and-after evidence. Use only from the configured repro runner.
disable-model-invocation: true
---

# Reproduce and fix

Read one [triage handoff](../../contracts/handoff.md). Reproduce the exact symptom through the target app's real surface. Verify an existing fix when one exists. Attempt one bounded fix only after a confirmed repro.

Load the configuration named by the runner. Read [adapters](../../contracts/adapters.md). If the configuration, handoff, repository adapter, or app-control adapter is missing, stop with the blocked status and write no source reply.

## Hard rules

- Freeze `coordinates` from the handoff. Copy them verbatim into every reply and the [result](../../contracts/result.md).
- Never create a root message in the source. Reply only under the frozen root.
- Preflight the source parent before every source reply.
- The coordinator is the only source and reporting writer.
- Delegated analysis workers are read-only and return findings or media notes.
- A code worker may edit only when its environment excludes source and reporting credentials and every source-write action. Otherwise the coordinator edits.
- Never give a worker a source token, posting instructions, source coordinates for posting, or permission to report externally.
- The exact discriminating symptom must appear twice through real interaction.
- State inspection may confirm an observation. It must not inject or force the symptom.
- No confirmed repro means no authored fix.
- Existing pull requests or commits switch the run to verify mode. Do not author over them.
- Keep captures, recordings, logs, and credentials out of source control.
- Use `principle-guard-the-context-window` for delegated analysis, and `principle-sequence-verifiable-units`, `principle-fix-root-causes`, and `principle-prove-it-works` through repro, fix, and verification.

## 1. Validate the handoff

1. Validate `schema_version`, `report_id`, `source`, and `coordinates` against the [handoff contract](../../contracts/handoff.md).
2. Reject the handoff when `handoff.action` is not `reproduce`, `classification` is not `bug` or `performance`, a marker is missing or duplicated, or `coordinates` is empty.
3. Compare `coordinates` with the report event when the runner supplied it. A mismatch is a rejection, not a repair.
4. Store the coordinates and stable permalink. Never replace them with a reply coordinate, a reporting-thread coordinate, or a status-message coordinate.
5. Call `verify_parent(coordinates)`. If it fails, stop with no write.

A rejected handoff writes a `blocked` result with the reason and exits without repro.

## 2. Apply ownership and fix-artifact gates

Re-read the source thread immediately before starting work.

### Someone is explicitly fixing it

Stop when a person clearly claims the fix, gives a concrete implementation plan, or asks another agent to implement, patch, fix, or open a pull request.

Do not treat these as fix ownership:

- A bot summarizes evidence.
- A tool looks up logs or tickets.
- Someone asks a bot to diagnose, explain, inspect, or reproduce.
- A bot posts a cause hypothesis without agreeing to implement it.

Judge the requested action, not the presence of a bot.

### A fix artifact already exists

If an open pull request or merged commit plausibly fixes this report, switch to [verify an existing fix](../../references/verify-existing-fix.md).

An artifact may come from the source thread, tracker issue, repository history, or pull request search. A claim without a commit or pull request is not a fix artifact. If a person owns the work but has not produced an artifact, stop. Do not race them.

## 3. Optional reporting thread

When a reporting adapter is configured, the coordinator may create one root status message in the operations thread. This is the only allowed root post in the repro flow. Store its coordinates separately from the source coordinates.

Use the configured status strings. Keep them short: reproducing, could not reproduce, blocked, reproduced, verifying existing fix, attempting bounded fix, draft pull request opened, fix did not land.

If no reporting adapter is configured, keep detailed status in the runner output. Never substitute a source root message.

## 4. Load the app-control adapter

Read the completed map named by `control.feature_map_path`, then use the skill or adapter named by `control.skill_name`.

Find the feature-map section that matches the reported user path. Read it before driving the app. If no section covers the feature, mark the run blocked instead of inventing a path or selector.

Require every capability in the [app-control contract](../../contracts/adapters.md#app-control-adapter):

1. Bring up the configured target app and test environment.
2. Navigate the mapped feature and exercise its documented states.
3. Drive the real surface with clicks, typing, keys, scrolling, drag, resize, or navigation.
4. Inspect state without mutating it.
5. Capture screenshots.
6. Start and stop a recording.
7. Clean up processes, sessions, profiles, and temporary data.

If the adapter is absent or any capability is missing, write a `blocked` result and stop. Do not pretend a screenshot, unit test, state mutation, or source reading is a repro.

## 5. Study the report

Read the full source thread and tracker issue when present. Collect:

- The exact action path.
- Expected and observed behavior.
- The discriminating state where they diverge.
- Frequency, version, environment, and platform.
- Attachments and error signatures.
- Candidate code area.

Inspect screenshots and video. Use read-only parallel workers for code history, test ideas, blast-radius mapping, and media review when useful. Each worker gets a narrow question.

Trace the action through the repository. Use `why` for regression history and defensive code. Form competing cause hypotheses and identify evidence that would separate them.

## 6. Reproduce

Bring up the target app through the app-control adapter. Confirm the correct app, workspace, account, data set, and feature state before acting. Use stable app markers; do not rely on window order or a familiar title alone.

Drive the reported path through real actions. Before calling it reproduced:

1. Name the correct final state.
2. Name the broken final state.
3. Reach the point where they diverge.
4. Observe the broken state.
5. Reset enough state to make the second attempt independent.
6. Repeat the same path and observe the same broken state again.
7. Cross-check a real state value when possible.

An expected dialog, loading state, or setup step is not the bug. Capture the final state that distinguishes correct from broken behavior.

Use the configured repro budget. If the symptom does not reproduce within it, write `could-not-reproduce`. If the environment cannot provide a required capability, write `blocked` and name what was missing.

## 7. Capture and review evidence

For a successful repro:

- Record the full path through the symptom.
- Capture a screenshot of the broken final state.
- Save a short note with the exact steps and observed state.
- Keep artifacts in the configured temporary artifact directory, outside the repository.

Have a read-only media reviewer answer one question: does the evidence visibly show the discriminating broken state? If the answer is no or uncertain, the repro is not confirmed. Capture better evidence or write `could-not-reproduce`.

Post detailed evidence only in the reporting thread when configured. Keep the source update concise.

## 8. Report the repro outcome

For `could-not-reproduce` or `blocked`, write the result and post nothing in the source. The reporting thread or runner output carries the result.

For a confirmed repro, run the source preflight and post at most one unprompted source reply:

- Say the issue reproduced.
- Link the reporting evidence thread when one exists.
- Include at most three short findings.
- Link the tracker issue when one exists.
- Do not ping an owner by default.

Attach evidence only when the source adapter keeps it inside the same source thread and the organization's retention policy allows it.

Wait for the configured rejection window. If a person shows that the setup or interpretation was wrong, correct the repro once. Do not start the fix phase until the window closes without a valid rejection.

## 9. Verify an existing fix

When a fix artifact exists, follow [verify an existing fix](../../references/verify-existing-fix.md). Verification must show the symptom on the baseline and its absence on the patched build. Both paths use the real surface twice.

Do not edit the existing fix, add a competing patch, or open a replacement pull request.

## 10. Qualify a bounded fix

Attempt a fix only when all of these hold:

- The outcome is a confirmed repro.
- Media review confirmed the broken final state.
- No existing fix artifact appeared.
- No person claimed the fix during the rejection window.
- Runtime evidence identifies the root cause.
- The likely change fits the configured fix budget and repository scope.
- The app-control adapter can run both baseline and patched builds.

If any condition fails, keep the repro result and stop without a pull request.

## 11. Root-cause and implement

The coordinator owns every source and reporting post, the final diff review, commits, and the pull request.

Read-only workers may trace code and history, propose tests, map blast radius, review a diff, and review media. They do not edit, run external writes, post status, or own the fix.

A tightly scoped code edit may be delegated only when tool isolation removes source and reporting credentials and every source-write action from that worker. The coordinator reviews the edit and runs or verifies the required tests. If isolation is uncertain, keep the edit in the coordinator.

Confirm the mechanism with runtime evidence. Eliminate competing hypotheses before editing. Fix the root cause with the smallest justified change.

- Invoke `tdd` when there is a cheap local test target, and write the failing test before the fix.
- State why TDD was skipped when the path is expensive, unclear, or integration-heavy.
- Keep unrelated cleanup out.
- Stop if the change grows beyond the configured effort or risk budget.

## 12. Prove the fix

Keep the original baseline evidence. On the patched build:

1. Run the same real surface path.
2. Repeat it twice.
3. Show that the broken state is gone.
4. Show the expected state in its place.
5. Capture an after recording and screenshot.
6. Cross-check the same real state value used for the baseline.

A compile, unit test, code review, or plausible diff is not after evidence.

Run focused tests, then smoke the blast radius around the changed behavior. Cover nearby states, inputs, permissions, platforms, and failure paths the change could affect. Stop without a pull request if a regression remains.

## 13. Open a draft pull request

Only after before-and-after proof:

- Review the final diff for unrelated changes and secrets.
- Run the repository's required checks.
- Create small ordered commits when the repository workflow allows it.
- Open a draft pull request through the repository adapter. Never merge or deploy.
- Link the tracker issue with the tracker's supported pull request syntax.
- Include the repro steps, root cause, test result, before and after evidence, and blast-radius checks.
- Run the pull request text and all source or reporting updates through `unslop`.

If pull request creation fails, do not claim success. Keep the commit or branch state in the result and mark the run `fix-failed`.

## 14. Clean up and write the result

Always call the app-control cleanup capability and remove temporary checkouts the run created. Keep artifacts only as long as the configured retention policy allows.

Write one [result](../../contracts/result.md). A `draft-opened` result requires non-empty baseline and after evidence plus a pull request URL. Every other status leaves the pull request null.
