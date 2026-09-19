"""Run all 10 briefs end-to-end through the full pipeline, score against hand-labels."""

import json

from rich.console import Console
from rich.table import Table
from rich.text import Text

from src.config import BRIEFS_PATH, require_keys
from src.human import start_run

console = Console()
require_keys()

with open(BRIEFS_PATH) as f:
    briefs = json.load(f)

results = []
correct = 0
false_positives = 0
false_negatives = 0

for b in briefs:
    console.print(f"[dim]Running brief {b['id']}: {b['brief'][:60]}...[/dim]")
    result = start_run(b["brief"])

    if result["status"] == "error":
        console.print(f"[red]  Error on brief {b['id']}: {result.get('error', 'unknown')}[/red]")
        continue

    actual_ask = result["status"] == "paused"
    question = result.get("question", "")[:60] if actual_ask else ""

    if actual_ask and b["should_ask"]:
        classification = "correct_ask"
        correct += 1
    elif not actual_ask and not b["should_ask"]:
        classification = "correct_silent"
        correct += 1
    elif actual_ask and not b["should_ask"]:
        classification = "false_positive"
        false_positives += 1
    else:
        classification = "false_negative"
        false_negatives += 1

    results.append({
        "id": b["id"],
        "should_ask": b["should_ask"],
        "actual_ask": actual_ask,
        "classification": classification,
        "question": question,
    })

table = Table(title="Full Pipeline Eval — Ask / Don't-Ask (askrate)")
table.add_column("ID", justify="right")
table.add_column("GT", justify="center")
table.add_column("Actual", justify="center")
table.add_column("Classification", justify="center")
table.add_column("Question (if asked)", max_width=60)

for r in results:
    gt_sym = "YES" if r["should_ask"] else "no"
    actual_sym = "YES" if r["actual_ask"] else "no"
    if r["classification"] in ("correct_ask", "correct_silent"):
        cls_sym = Text("✓ " + r["classification"], style="green")
    elif r["classification"] == "false_positive":
        cls_sym = Text("✗ false_positive", style="red")
    else:
        cls_sym = Text("✗ false_negative", style="red")
    table.add_row(
        str(r["id"]),
        gt_sym,
        actual_sym,
        cls_sym,
        r["question"] or "—",
    )

console.print(table)
console.print()
console.print(
    f"{correct}/10 correct on ask/don't-ask, "
    f"{false_positives} false positives (asked when shouldn't), "
    f"{false_negatives} false negatives (stayed silent when should have asked)"
)
