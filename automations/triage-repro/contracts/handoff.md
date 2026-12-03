# Triage handoff

Triage ends with one JSON handoff. Repro accepts it only when it is structurally valid and still points at the same frozen coordinates.

## Shape

```json
{
  "schema_version": 1,
  "report_id": "github-issues:example-org/example-repo#123",
  "source": "github-issues",
  "coordinates": {
    "owner": "example-org",
    "repo": "example-repo",
    "issue": "123",
    "thread": "123"
  },
  "classification": "bug",
  "confidence": "high",
  "verdict": "The dialog closes before the download starts. The export path returns early when the file name contains a comma.",
  "marker": "[triage:bug]",
  "tracker": {
    "action": "created",
    "issue_url": "https://github.com/example-org/example-repo/issues/456"
  },
  "evidence": [
    "The report shows the dialog closing before the file appears.",
    "The export path returns before the download call."
  ],
  "handoff": {
    "action": "reproduce",
    "reason": "A clear bug with a recorded user path."
  },
  "created_at": "2026-01-02T03:10:00Z"
}
```

## Fields

- `schema_version`: `1`.
- `report_id`, `source`, `coordinates`: copied verbatim from the report event.
- `classification`: one of `bug`, `performance`, `feature`, `question`, `reroute`, `other`.
- `confidence`: `high`, `medium`, or `low`.
- `verdict`: a short source-thread reply. Keep it evidence-led and link the tracker issue when one exists.
- `marker`: the configured marker string for the classification. The source adapter may post it as the last line of the verdict.
- `tracker`: `action` is `none`, `linked`, or `created`; include `issue_url` for `linked` and `created`.
- `evidence`: short strings naming the report facts or cause-tracing findings that support the classification.
- `handoff.action`: `reproduce` only for `bug` or `performance`; `stop` for feature, question, reroute, other, or an unsure bug; `human` when a person must decide.
- `handoff.reason`: one sentence naming why the line stops or continues.
- `created_at`: the handoff time.

## Repro acceptance

Repro rejects the handoff when any of these hold:

- `schema_version` is not `1`.
- `handoff.action` is not `reproduce`.
- `classification` is not `bug` or `performance`.
- `coordinates` differs from the report event or is empty.
- The marker is missing, duplicated, or unknown.
- The tracker action is `created` but no issue URL is present.

A rejected handoff produces no repro, no fix, and no pull request. Write the reason to the runner output and exit with the blocked status.

The [fixture](../fixtures/triage-handoff.example.json) is a valid handoff with no external service.
