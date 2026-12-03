#!/usr/bin/env python3
"""Validate the offline triage-repro fixtures against the pack contracts."""

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
required_event = ("schema_version", "report_id", "source", "coordinates", "text")
classifications = {"bug", "performance", "feature", "question", "reroute", "other"}
actions = {"reproduce", "stop", "human"}
finish_states = {
    "reproduced",
    "could-not-reproduce",
    "blocked",
    "verified",
    "insufficient-fix",
    "fix-failed",
    "draft-opened",
}


def load(name):
    path = ROOT / name
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def fail(message):
    print(f"fixture check failed: {message}", file=sys.stderr)
    raise SystemExit(1)


def check_event(event):
    for key in required_event:
        if key not in event:
            fail(f"report event is missing {key}")
    if event["schema_version"] != 1:
        fail("report event schema_version must be 1")
    source = event["source"]
    if not isinstance(source, dict) or not source.get("adapter") or not source.get("id"):
        fail("report event source needs adapter and id")
    expected_id = f"{source['adapter']}:{source['id']}"
    if event["report_id"] != expected_id:
        fail(f"report_id must be {expected_id}")
    if not isinstance(event["coordinates"], dict) or not event["coordinates"]:
        fail("report event coordinates must be a non-empty object")
    if not isinstance(event["text"], str) or not event["text"].strip():
        fail("report event text must be non-empty")
    if not isinstance(event.get("attachments", []), list):
        fail("report event attachments must be a list")
    return event


def check_handoff(handoff, event):
    if handoff.get("schema_version") != 1:
        fail("handoff schema_version must be 1")
    if handoff.get("report_id") != event["report_id"]:
        fail("handoff report_id does not match the event")
    if handoff.get("source") != event["source"]["adapter"]:
        fail("handoff source does not match the event")
    if handoff.get("coordinates") != event["coordinates"]:
        fail("handoff coordinates must be copied verbatim")
    if handoff.get("classification") not in classifications:
        fail("handoff classification is unknown")
    if handoff.get("handoff", {}).get("action") not in actions:
        fail("handoff action is unknown")
    tracker = handoff.get("tracker", {})
    if tracker.get("action") == "created" and not tracker.get("issue_url"):
        fail("created tracker action needs an issue_url")
    if handoff["handoff"]["action"] == "reproduce" and handoff["classification"] not in {
        "bug",
        "performance",
    }:
        fail("only bug or performance may hand off to reproduce")
    if not handoff.get("marker", "").startswith("[triage:"):
        fail("handoff marker must use the triage marker form")
    return handoff


def check_result(result, event):
    if result.get("schema_version") != 1:
        fail("result schema_version must be 1")
    if result.get("report_id") != event["report_id"]:
        fail("result report_id does not match the event")
    if result.get("coordinates") != event["coordinates"]:
        fail("result coordinates must be copied verbatim")
    if result.get("status") not in finish_states:
        fail("result status is unknown")
    evidence = result.get("evidence", {})
    if result["status"] == "draft-opened":
        if not evidence.get("baseline") or not evidence.get("after"):
            fail("draft-opened needs baseline and after evidence")
        if not result.get("draft_pull_request"):
            fail("draft-opened needs a pull request URL")
    elif result.get("draft_pull_request") is not None:
        fail("only draft-opened may carry a pull request URL")
    return result


def local_triage(event):
    """Run a tiny local classifier over the fixture event, with no adapter."""
    text = event["text"].lower()
    if "dialog" in text and "export" in text:
        classification = "bug"
        action = "reproduce"
        reason = "The fixture text names a broken export path."
    else:
        classification = "other"
        action = "stop"
        reason = "The fixture classifier found no clear defect."
    return {
        "schema_version": 1,
        "report_id": event["report_id"],
        "source": event["source"]["adapter"],
        "coordinates": event["coordinates"],
        "classification": classification,
        "confidence": "high",
        "verdict": "fixture classifier",
        "marker": f"[triage:{classification}]",
        "tracker": {"action": "none"},
        "evidence": ["fixture classification rule"],
        "handoff": {"action": action, "reason": reason},
        "created_at": "2026-01-02T03:10:00Z",
    }


def main():
    event = check_event(load("report-event.example.json"))
    expected = load("triage-handoff.example.json")
    actual = local_triage(event)
    for key in ("report_id", "source", "coordinates", "classification"):
        if actual[key] != expected[key]:
            fail(f"local triage disagrees with the example handoff on {key}")
    if actual["handoff"]["action"] != expected["handoff"]["action"]:
        fail("local triage disagrees with the example handoff action")
    check_handoff(expected, event)
    check_result(load("result.example.json"), event)
    print("ok: local triage produced the example handoff; result satisfies the contracts")


if __name__ == "__main__":
    main()
