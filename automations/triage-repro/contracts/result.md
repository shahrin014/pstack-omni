# Repro result

Repro ends with one JSON result. The runner stores it, and a human or dashboard reads it. A result never substitutes for evidence.

## Shape

```json
{
  "schema_version": 1,
  "report_id": "github-issues:example-org/example-repo#123",
  "status": "reproduced",
  "coordinates": {
    "owner": "example-org",
    "repo": "example-repo",
    "issue": "123",
    "thread": "123"
  },
  "evidence": {
    "baseline": [
      "/artifacts/export-closed-before.png",
      "/artifacts/export-closed-before.mp4"
    ],
    "after": [],
    "state_checks": ["download list is empty after the dialog closes"]
  },
  "draft_pull_request": null,
  "reason": "The symptom reproduced twice through the real export dialog.",
  "created_at": "2026-01-02T04:20:00Z"
}
```

## Status

- `reproduced`: the symptom appeared twice through the real app. No fix was attempted, or the fix gate stopped.
- `could-not-reproduce`: the budget expired without the symptom. No fix was attempted.
- `blocked`: a required capability, configuration, environment, or piece of evidence is missing. Do not invent a substitute.
- `verified`: an existing fix resolved the symptom on the patched build.
- `insufficient-fix`: an existing or authored fix did not resolve the symptom.
- `fix-failed`: the bounded fix did not pass before-and-after proof or required checks.
- `draft-opened`: before-and-after proof passed and a draft pull request exists.

## Rules

- `evidence.baseline` and `evidence.after` hold paths or URLs, never inline secrets or raw credentials.
- A `draft-opened` status requires non-empty baseline and after evidence and a pull request URL.
- `draft_pull_request` is a URL or `null`.
- Every status except `draft-opened` must leave `draft_pull_request` as `null`.
- Missing evidence is a `blocked` or `fix-failed` result, not a success.
