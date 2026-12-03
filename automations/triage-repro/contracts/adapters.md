# Adapter contracts

The pack never calls a reporting service, tracker, source system, repository host, or app directly. Each integration implements one adapter contract. An adapter may be an MCP server, a CLI, a small HTTP wrapper, or a script. Swapping an adapter changes one configuration value, not a stage.

## Configuration

The runner reads one configuration file outside the pack. The file names adapters and non-secret options. Credentials and endpoint secrets stay in the runner's environment or secret manager. Never put a token, cookie, password, or private key in the pack, a report event, a handoff, a prompt, an artifact, or source control.

The shipped [configuration example](../templates/configuration.example.yaml) lists the adapter slots. Copy it outside the pack and fill only your choices.

## Source adapter

Reads the report and writes replies to its source. A provider integration is optional: a local adapter can turn a queued file into the event and record replies without an external service.

Required operations:

- `read(coordinates) -> report`: return the root report and its replies.
- `verify_parent(coordinates) -> ok`: confirm the root exists, is readable, and matches the coordinates.
- `reply(coordinates, body, attachments) -> message_ref`: create a reply under the root. Reject an empty thread coordinate. Never create a root message in the source channel.
- `permalink(coordinates) -> url`: return a stable link to the root.
- `download(attachment_ref, target_dir) -> local_path`: fetch one attachment when the report has media.

Optional operations:

- `watch(coordinates, since) -> messages`: return new replies after a timestamp.
- `identities() -> identity_set`: name the triage identity when the source distinguishes authors.

The adapter must return coordinates exactly as the runner passes them. It must not rewrite a reply coordinate into a root, a channel, a private message, or a new thread.

## Tracker adapter

Optional. Triage may classify and hand off without a tracker; it must then use `tracker.action: none`.

Required operations when configured:

- `search(query) -> issues`: search by text, state, label, source URL, and date range.
- `read(issue_id) -> issue`: return the issue, its state, and its links.
- `create(fields, source_url) -> issue`: create a self-contained issue and return its id and URL.
- `update(issue_id, patch) -> issue`: update only the named fields; preserve unrelated fields.
- `link(issue_id, source_url, note) -> issue`: attach the source link and one recurrence note.
- `compensate(issue_id) -> ok`: cancel, close, or delete an issue this run created when the source handoff cannot be written.

The adapter resolves team, project, status, and labels from configuration at runtime. It never invents ids, creates labels, assigns people, or guesses priority unless the configuration explicitly requires that value.

## Reporting adapter

Optional. It carries status updates outside the source thread, so a long run does not add noise to the report.

Required operations when configured:

- `post_status(thread, status, detail) -> status_ref`
- `update_status(status_ref, status, detail) -> ok`
- `reply(thread, body) -> message_ref`

A reporting adapter never receives source-write permission. If no reporting adapter is configured, detailed progress stays in the runner output.

## Repository adapter

Required for history and for any fix attempt.

Required operations:

- `checkout(repository, revision, worktree) -> path`: create an isolated checkout.
- `history(path, range) -> commits`: return commits that touched a path.
- `read_pr(url) -> pull_request`: return state, base, head, checks, and files.
- `open_draft_pr(fields) -> url`: open a draft pull request. Reject a non-draft request.
- `cleanup(worktree) -> ok`: remove the checkout without deleting user work.

The adapter must never merge, deploy, release, or close a pull request. A fix stage may only open a draft.

## App-control adapter

Required for repro. A missing capability stops the run; it never becomes a source-reading or unit-test substitute.

Required operations:

- `bring_up(revision, environment, artifact_dir) -> session`: start the target revision and confirm the correct app with stable markers.
- `drive(session, action) -> observation`: perform real user actions such as click, type, key, scroll, drag, resize, or navigate. Return each action and the observed state change.
- `inspect(session, query) -> value`: read state without mutating it.
- `screenshot(session, path) -> capture`: capture the current state, with enough app chrome to prove the app identity.
- `record_start(session, path) -> recording` and `record_stop(recording) -> capture`: record the repro path.
- `reset(session) -> session`: return to a fresh state for a second independent attempt.
- `cleanup(session) -> report`: stop processes and remove disposable profiles, data, ports, and captures past retention.

The adapter must report its capabilities before the repro starts. It must distinguish the target app from a similar window, shell, or production instance. It must use roles, labels, ARIA relationships, stable component markers, or purpose-named attributes; never generated classes, dynamic hashes, child indexes, or DOM position. It must not set internal state, call hidden methods, write storage directly, or inject DOM changes to create the symptom.

See [feature-map.example.md](../references/feature-map.example.md) for the user-facing map the adapter drives.

## Failure behavior

Every stage fails closed:

- Missing or malformed configuration: exit before any write.
- Missing required adapter: stop the stage, write the reason to the runner output, and exit with the blocked status.
- Missing capability: stop before repro or before the affected adapter write.
- Missing evidence: stop before a fix or a draft pull request.
- Failed source preflight: no source write and no tracker create.
- Failed tracker compensation: report the failure; never claim the source reply landed.

An adapter never retries a write that may have landed. It reads back first and treats an uncertain result as a failure.
