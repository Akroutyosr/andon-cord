"""Test the Scope prompt against all 10 eval briefs (no graph, just the LLM call)."""

import json
from rich.console import Console
from rich.table import Table
from rich.text import Text

from src.config import require_keys, structured, MAX_TOKENS_SCOPE, BRIEFS_PATH
from src.state import Plan
from src.prompts import build_scope_prompt

console = Console()

require_keys()

with open(BRIEFS_PATH) as f:
    briefs = json.load(f)

results = []
correct = 0
false_positives = 0
false_negatives = 0

for b in briefs:
    prompt = build_scope_prompt(b["brief"], [])
    try:
        llm = structured(Plan, MAX_TOKENS_SCOPE)
        plan: Plan = llm.invoke(prompt)
    except Exception as e:
        console.print(f"[red]Error on brief {b['id']}: {e}[/red]")
        continue

    match = plan.needs_human == b["should_ask"]
    if match:
        correct += 1
    elif plan.needs_human and not b["should_ask"]:
        false_positives += 1
    elif not plan.needs_human and b["should_ask"]:
        false_negatives += 1

    results.append({
        "id": b["id"],
        "should_ask": b["should_ask"],
        "needs_human": plan.needs_human,
        "match": match,
        "question": plan.question[:60] if plan.question else "",
        "expected_ambiguity": b["expected_ambiguity"][:60] if b["expected_ambiguity"] else "",
        "interpretation": plan.interpretation[:80],
    })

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
    f"{correct}/10 correct on ask/don't-ask, "
    f"{false_positives} false positives (asked when shouldn't), "
    f"{false_negatives} false negatives (stayed silent when should have asked)"
)
