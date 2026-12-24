"""Record a live replay run against a running uvicorn server on localhost:8000."""

import json
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE_URL = "http://localhost:8000"
MODEL = "openai/gpt-oss-120b"
BRIEF = "Should I adopt TypeScript for this project?"
ANSWERS = {
    "scope": "It's a solo prototype, I'm the only developer, expected to live about 2 months.",
    "advise": "I care more about avoiding runtime bugs than speed, even for a short project.",
}
OUT_PATH = Path(__file__).resolve().parent.parent / "docs" / "replay_run.json"
REQUEST_TIMEOUT_S = 300


def post_json(url: str, body: dict) -> tuple[dict, float]:
    """POST JSON body to url and return (unmodified parsed JSON response, elapsed_s)."""
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    t0 = time.monotonic()
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_S) as resp:
        raw = resp.read().decode("utf-8")
    elapsed_s = round(time.monotonic() - t0, 3)
    return json.loads(raw), elapsed_s


def main() -> int:
    recorded_at = datetime.now(timezone.utc).isoformat()
    steps: list[dict] = []
    seen_pauses: set[str] = set()

    # Step 1: start the run with POST /briefs
    req_body = {"brief": BRIEF}
    try:
        resp_body, elapsed_s = post_json(f"{BASE_URL}/briefs", req_body)
    except urllib.error.URLError as exc:
        print(f"Failed to reach {BASE_URL}/briefs: {exc}", file=sys.stderr)
        return 1

    steps.append({"request": req_body, "response": resp_body, "elapsed_s": elapsed_s})
    thread_id = resp_body.get("thread_id", "")
    status = resp_body.get("status", "")
    paused_at = resp_body.get("paused_at", "")
    print(f"Step 1 (POST /briefs): status={status!r} paused_at={paused_at!r} elapsed={elapsed_s}s")

    # Follow pauses until status is "done" or "error"
    while status == "paused":
        if paused_at not in ANSWERS:
            print(f"Unexpected paused_at={paused_at!r}; stopping.", file=sys.stderr)
            break
        seen_pauses.add(paused_at)
        answer_body = {"answer": ANSWERS[paused_at]}
        try:
            resp_body, elapsed_s = post_json(
                f"{BASE_URL}/briefs/{thread_id}/answer",
                answer_body,
            )
        except urllib.error.URLError as exc:
            print(f"Failed to reach {BASE_URL}/briefs/{thread_id}/answer: {exc}", file=sys.stderr)
            return 1

        steps.append({"request": answer_body, "response": resp_body, "elapsed_s": elapsed_s})
        status = resp_body.get("status", "")
        paused_at = resp_body.get("paused_at", "")
        print(
            f"Step {len(steps)} (POST /briefs/{thread_id}/answer): "
            f"status={status!r} paused_at={paused_at!r} elapsed={elapsed_s}s"
        )

    payload = {
        "recorded_at": recorded_at,
        "model": MODEL,
        "brief": BRIEF,
        "steps": steps,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Saved replay to {OUT_PATH}")

    has_both = {"scope", "advise"}.issubset(seen_pauses)
    if has_both:
        print("Recorded both a 'scope' pause and an 'advise' pause.")
        return 0

    missing = sorted({"scope", "advise"} - seen_pauses)
    print(
        f"Run did NOT show both a 'scope' pause and an 'advise' pause "
        f"(seen={sorted(seen_pauses)}, missing={missing}, final_status={status!r}). "
        "Please rerun since the model is non-deterministic."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
