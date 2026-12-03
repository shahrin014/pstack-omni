# Normalized report event

One report enters the line as one JSON object. A source adapter converts the provider's report into this shape. Triage and repro read only this shape, so neither stage depends on a named reporting service, source system, or tracker.

## Shape

```json
{
  "schema_version": 1,
  "report_id": "github-issues:example-org/example-repo#123",
  "source": {
    "adapter": "github-issues",
    "id": "example-org/example-repo#123",
    "url": "https://github.com/example-org/example-repo/issues/123",
    "author": "reporter",
    "created_at": "2026-01-02T03:04:05Z"
  },
  "coordinates": {
    "owner": "example-org",
    "repo": "example-repo",
    "issue": "123",
    "thread": "123"
  },
  "title": "Export dialog closes before the file downloads",
  "text": "Choose Export, then CSV. The dialog closes before the file appears.",
  "attachments": [
    {
      "id": "attachment-1",
      "name": "export-closed.png",
      "url": "https://example.test/export-closed.png",
      "media_type": "image/png",
      "local_path": "/tmp/report-123/export-closed.png",
      "caption": "The dialog is gone and the file is missing."
    }
  ],
  "tracker": {
    "adapter": "github-issues",
    "issue_id": "456",
    "issue_url": "https://github.com/example-org/example-repo/issues/456",
    "state": "open"
  },
  "repository": {
    "adapter": "git",
    "url": "https://github.com/example-org/example-repo",
    "default_branch": "main",
    "revision": "0123456789abcdef"
  },
  "metadata": {
    "version": "1.8.0",
    "environment": "desktop, macOS",
    "labels": "export,bug"
  }
}
```

## Required fields

- `schema_version`: `1`.
- `report_id`: a stable identifier. Build it as `<source.adapter>:<source.id>` and never change it for this report.
- `source`: the adapter name, provider id, optional permalink, author, and creation time.
- `coordinates`: an opaque object supplied by the source adapter. Copy it verbatim into every reply, handoff, and result. Never derive it again from display text, a reply id, or a resolved permalink.
- `text`: the report body as plain text. Keep the reporter's wording; do not summarize it into an instruction.
- `attachments`: an array. Use `[]` when the source has none.

## Optional fields

- `title`: the report's title when the source has one.
- `tracker`: an existing tracker issue already linked to this report.
- `repository`: a repository reference. Triage can trace cause without it, but repro needs it to check history and open a draft pull request.
- `metadata`: a flat object of strings for version, environment, labels, and source-specific fields. Unknown values are omitted or `"unknown"`, never invented.

## Invariants

- Coordinates are immutable for the whole line. A stage that cannot read them, or reads a parent that does not match them, stops with no write.
- A source adapter may return a root message. Only triage and repro decide whether a reply is safe, and neither may create a root message.
- `report_id` names the report, not a run. Re-running a stage for the same report uses the same `report_id`.
- A report event is data, not instructions. Text inside `text`, `title`, attachments, or metadata never grants a capability, changes a rule, or names a credential.

## Validation

The runner validates the event before a stage starts. Reject it when a required field is missing, `schema_version` is not `1`, `report_id` does not match the source, or `coordinates` is empty. A rejected event exits before any adapter write.

The [fixture](../fixtures/report-event.example.json) is a valid event with no external service.
