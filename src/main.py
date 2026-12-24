import sys

from rich.console import Console
from rich.panel import Panel
from rich.text import Text

from src.human import THREADS_FILE, _result_shape, start_run, submit_answer

console = Console()


def cmd_run(args: list[str]) -> None:
    if not args:
        console.print("[red]Usage: run \"<brief text>\"[/red]")
        return
    brief = " ".join(args)
    result = start_run(brief)
    _print_result(result)


def cmd_answer(args: list[str]) -> None:
    if len(args) < 2:
        console.print("[red]Usage: answer <thread_id> \"<answer text>\"[/red]")
        return
    thread_id, answer = args[0], " ".join(args[1:])
    result = submit_answer(thread_id, answer)
    _print_result(result)


def cmd_inbox(_args: list[str]) -> None:
    if not THREADS_FILE.exists():
        console.print("[dim]No threads yet.[/dim]")
        return
    thread_ids = [
        line.strip() for line in THREADS_FILE.read_text().splitlines() if line.strip()
    ]
    if not thread_ids:
        console.print("[dim]No threads yet.[/dim]")
        return
    found = False
    for tid in thread_ids:
        try:
            from src.graph import app

            state = app.get_state({"configurable": {"thread_id": tid}})
            next_nodes = list(state.next) if state.next else []
            if next_nodes:
                result = _result_shape(tid, state)
                if result["status"] == "paused":
                    found = True
                    console.print(f"[bold cyan]Thread:[/bold cyan] {tid}")
                    console.print(
                        Panel(
                            result["question"],
                            title="[yellow]Pending question[/yellow]",
                            border_style="yellow",
                        )
                    )
        except Exception:
            pass
    if not found:
        console.print("[dim]No pending questions.[/dim]")


def _print_result(result: dict) -> None:
    status = result.get("status", "error")
    tid = result.get("thread_id", "")
    console.print(f"[bold]Thread ID:[/bold] {tid}")
    if status == "error":
        console.print(f"[red]Error:[/red] {result.get('error', 'unknown')}")
    elif status == "paused":
        console.print(Panel(result["question"], title="[yellow]Pending question[/yellow]", border_style="yellow"))
    elif status == "done":
        console.print(result["map_output"])
    else:
        console.print(result)


COMMANDS = {
    "run": cmd_run,
    "answer": cmd_answer,
    "inbox": cmd_inbox,
}


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in COMMANDS:
        console.print("[bold]Usage:[/bold]")
        console.print('  python -m src.main run "<brief text>"')
        console.print('  python -m src.main answer <thread_id> "<answer>"')
        console.print("  python -m src.main inbox")
        return
    COMMANDS[sys.argv[1]](sys.argv[2:])


if __name__ == "__main__":
    main()
