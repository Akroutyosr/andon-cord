"""Compare Map output with cord answered vs cord forced silent."""

import sqlite3
import uuid

from langgraph.graph import END, START, StateGraph
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.types import Command
from rich.console import Console
from rich.panel import Panel

from src.config import DB_PATH
from src.graph import app, scope_node, extract_node, map_node
from src.human import start_run, submit_answer
from src.state import ResearchState

console = Console()

BRIEF = "Should our team switch from REST to gRPC?"
ANSWER = "Team of 4, current latency is fine, main concern is onboarding new hires quickly."


# ---------------------------------------------------------------------------
# Forced-silent graph: same nodes, but scope_node's needs_human is overridden
# ---------------------------------------------------------------------------

def silent_scope(state: ResearchState) -> dict:
    """scope_node with needs_human forced to False — cord never fires."""
    out = scope_node(state)
    out["needs_human"] = False
    return out


sg = StateGraph(ResearchState)
sg.add_node("scope", silent_scope)
sg.add_node("extract", extract_node)
sg.add_node("map", map_node)
sg.add_edge(START, "scope")
sg.add_edge("scope", "extract")
sg.add_edge("extract", "map")
sg.add_edge("map", END)

silent_app = sg.compile(
    checkpointer=SqliteSaver(sqlite3.connect(str(DB_PATH), check_same_thread=False))
)


def run_ask() -> dict:
    """Run the brief through the normal pipeline with a cord-pull + answer."""
    result = start_run(BRIEF)
    if result["status"] == "paused":
        result = submit_answer(result["thread_id"], ANSWER)
    return result


def run_forced_silent() -> dict:
    """Run the brief with needs_human forced False — cord never fires."""
    thread_id = str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}
    silent_app.invoke({"brief": BRIEF}, config)
    state = silent_app.get_state(config)
    return {
        "interpretation": state.values.get("interpretation", ""),
        "map_output": state.values.get("map_output", ""),
    }


def diff_maps(ask_output: str, silent_output: str) -> list[str]:
    """Find 2-3 sentences that appear in one map but not the other."""
    ask_lines = [l.strip() for l in ask_output.splitlines() if l.strip().startswith("- ")]
    silent_lines = [l.strip() for l in silent_output.splitlines() if l.strip().startswith("- ")]

    ask_set = set(ask_lines)
    silent_set = set(silent_lines)

    only_ask = ask_set - silent_set
    only_silent = silent_set - ask_set

    highlights = []
    for line in list(only_ask)[:2]:
        highlights.append(f"[green]Only in 'ask' mode:[/green] {line}")
    for line in list(only_silent)[:1]:
        highlights.append(f"[red]Only in 'forced-silent' mode:[/red] {line}")
    return highlights


# ---------------------------------------------------------------------------
# Run both modes
# ---------------------------------------------------------------------------

console.print(f"[bold]Brief:[/bold] {BRIEF}\n")

console.print("[bold cyan]Running 'ask' mode...[/bold cyan]")
ask_result = run_ask()
ask_interp = ""
# Re-invoke to get interpretation (start_run doesn't return it, only map_output)
thread_id = ask_result.get("thread_id", "")
if thread_id:
    from src.graph import app as real_app
    state = real_app.get_state({"configurable": {"thread_id": thread_id}})
    ask_interp = state.values.get("interpretation", "")
ask_output = ask_result.get("map_output", "")

console.print("[bold cyan]Running 'forced-silent' mode...[/bold cyan]")
silent_result = run_forced_silent()
silent_interp = silent_result["interpretation"]
silent_output = silent_result["map_output"]

# ---------------------------------------------------------------------------
# Print results
# ---------------------------------------------------------------------------

console.print()
console.print(Panel(ask_interp or "(none)", title="[green]Ask mode — interpretation[/green]", border_style="green"))
console.print(Panel(ask_output or "(empty)", title="[green]Ask mode — map_output[/green]", border_style="green"))

console.print()
console.print(Panel(silent_interp or "(none)", title="[red]Forced-silent — interpretation[/red]", border_style="red"))
console.print(Panel(silent_output or "(empty)", title="[red]Forced-silent — map_output[/red]", border_style="red"))

console.print()
console.print("[bold]Key differences:[/bold]")
highlights = diff_maps(ask_output, silent_output)
if highlights:
    for h in highlights:
        console.print(f"  {h}")
else:
    console.print("  [dim]No meaningful differences found in bullet-point lines.[/dim]")
