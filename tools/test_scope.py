"""Test the Scope prompt against all eval briefs (no graph, just the LLM call)."""

import argparse
import json
from rich.console import Console
from rich.table import Table
from rich.text import Text

from src.config import require_keys, structured, MAX_TOKENS_SCOPE, BRIEFS_PATH
from src.state import Plan
from src.prompts import build_scope_prompt

console = Console()

parser = argparse.ArgumentParser(description="Evaluate the Scope ask/don't-ask prompt.")
parser.add_argument(
    "--runs",
    type=int,
    default=1,
    help="Number of times to run every brief (default: 1).",
)
args = parser.parse_args()
if args.runs < 1:
    parser.error("--runs must be at least 1")

require_keys()

with open(BRIEFS_PATH) as f:
    briefs = json.load(f)


def evaluate_brief(b: dict) -> dict | None:
    """Run one Scope evaluation for a single brief."""
    prompt = build_scope_prompt(b["brief"], [])
    try:
        llm = structured(Plan, MAX_TOKENS_SCOPE)
        plan: Plan = llm.invoke(prompt)
    except Exception as e:
        console.print(f"[red]Error on brief {b['id']}: {e}[/red]")
        return None

    match = plan.needs_human == b["should_ask"]
    return {
        "id": b["id"],
        "should_ask": b["should_ask"],
        "needs_human": plan.needs_human,
        "match": match,
        "question": plan.question[:60] if plan.question else "",
        "expected_ambiguity": b["expected_ambiguity"][:60] if b["expected_ambiguity"] else "",
        "interpretation": plan.interpretation[:80],
    }


# First run: keeps the original single-run output format.
results = []
correct = 0
false_positives = 0
false_negatives = 0
per_brief = {
    b["id"]: {"asked": 0, "matched": 0}
    for b in briefs
}

for b in briefs:
    r = evaluate_brief(b)
    if r is None:
        continue

    if r["match"]:
        correct += 1
    elif r["needs_human"] and not r["should_ask"]:
        false_positives += 1
    elif not r["needs_human"] and r["should_ask"]:
        false_negatives += 1

    per_brief[b["id"]]["asked"] += 1 if r["needs_human"] else 0
    per_brief[b["id"]]["matched"] += 1 if r["match"] else 0
    results.append(r)

table = Table(title="Scope Prompt Eval — Ask / Don't-Ask")
table.add_column("ID", justify="right")
table.add_column("GT", justify="center")
table.add_column("Model", justify="center")
table.add_column("Match", justify="center")
table.add_column("Question (model)", max_width=60)
table.add_column("Expected ambiguity", max_width=60)

for r in results:
    gt_sym = "YES" if r["should_ask"] else "no"
    model_sym = "YES" if r["needs_human"] else "no"
    match_sym = Text("✓", style="green") if r["match"] else Text("✗", style="red")
    table.add_row(
        str(r["id"]),
        gt_sym,
        model_sym,
        match_sym,
        r["question"] or "—",
        r["expected_ambiguity"] or "—",
    )

console.print(table)
console.print()
console.print(
    f"{correct}/{len(briefs)} correct on ask/don't-ask, "
    f"{false_positives} false positives (asked when shouldn't), "
    f"{false_negatives} false negatives (stayed silent when should have asked)"
)

if args.runs > 1:
    run_correct_counts = [correct]
    run_matches = [{r["id"]: r["match"] for r in results}]

    for _run_idx in range(2, args.runs + 1):
        run_correct = 0
        current_matches = {}
        for b in briefs:
            r = evaluate_brief(b)
            if r is None:
                continue

            if r["match"]:
                run_correct += 1
            current_matches[b["id"]] = r["match"]
            per_brief[b["id"]]["asked"] += 1 if r["needs_human"] else 0
            per_brief[b["id"]]["matched"] += 1 if r["match"] else 0
        run_correct_counts.append(run_correct)
        run_matches.append(current_matches)

    multi_table = Table(title=f"Scope Prompt Eval — {args.runs} Runs per Brief")
    multi_table.add_column("ID", justify="right")
    multi_table.add_column("GT", justify="center")
    multi_table.add_column("Asked", justify="center")
    multi_table.add_column("Label", justify="center")

    for b in briefs:
        stats = per_brief[b["id"]]
        asked = stats["asked"]
        matched = stats["matched"]
        if matched == args.runs:
            label = Text("always correct", style="green")
        elif matched == 0:
            label = Text("always wrong", style="red")
        else:
            label = Text("flaky", style="yellow")

        multi_table.add_row(
            str(b["id"]),
            "YES" if b["should_ask"] else "no",
            f"{asked}/{args.runs}",
            label,
        )

    console.print()
    console.print(multi_table)
    console.print()

    domains = [
        ("engineering", set(range(1, 11))),
        ("PM", set(range(11, 16))),
        ("competitive", set(range(16, 20))),
    ]

    for idx, run_correct in enumerate(run_correct_counts, start=1):
        console.print(f"Run {idx}: {run_correct}/{len(briefs)} correct")
        matches = run_matches[idx - 1]
        domain_parts = []
        for domain_name, domain_ids in domains:
            domain_briefs = [b for b in briefs if b["id"] in domain_ids]
            domain_correct = sum(
                1 for b in domain_briefs if matches.get(b["id"], False)
            )
            domain_parts.append(
                f"{domain_name} {domain_correct}/{len(domain_briefs)}"
            )
        console.print(f"  Domains: {', '.join(domain_parts)}")
    mean = sum(run_correct_counts) / len(run_correct_counts)
    console.print(
        f"Min: {min(run_correct_counts)}/{len(briefs)}, "
        f"Max: {max(run_correct_counts)}/{len(briefs)}, "
        f"Mean: {mean:.2f}/{len(briefs)}"
    )
