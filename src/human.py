import uuid

from langgraph.types import Command

from src.config import ROOT
from src.graph import app

THREADS_FILE = ROOT / "data" / "threads.txt"


def _track_thread(thread_id: str) -> None:
    """Append a thread_id to data/threads.txt for later inbox lookup."""
    THREADS_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(THREADS_FILE, "a") as f:
        f.write(thread_id + "\n")


def _result_shape(thread_id: str, state) -> dict:
    """Build the standard return dict from a graph state."""
    next_nodes = list(state.next) if state.next else []
    vals = state.values

    paused_at = ""
    question = ""
    if "ask" in next_nodes:
        paused_at = "scope"
        question = vals.get("question", "")
    elif "ask_advise" in next_nodes:
        paused_at = "advise"
        question = vals.get("advice_question", "")

    # Consistency check: paused_at="" means status="done", but if
    # advice_needs_human was True the pause was silently swallowed.
    if not paused_at and vals.get("advice_needs_human"):
        print(
            "[INCONSISTENCY] paused_at is empty (status will be 'done') but "
            "advice_needs_human is True — a pause at the Advise stage was "
            f"silently swallowed. state keys: {list(vals.keys())}"
        )

    return {
        "thread_id": thread_id,
        "status": "paused" if paused_at else "done",
        "paused_at": paused_at,
        "question": question,
        "map_output": vals.get("map_output", ""),
        "advice_explanation": vals.get("advice_explanation", ""),
        "advice_options": vals.get("advice_options", []),
        "advice_plan": vals.get("advice_plan", ""),
        "error": "",
    }


def start_run(brief: str) -> dict:
    """Start a new research run. Returns status dict."""
    thread_id = str(uuid.uuid4())
    try:
        config = {"configurable": {"thread_id": thread_id}}
        app.invoke({"brief": brief}, config)
        state = app.get_state(config)
        result = _result_shape(thread_id, state)
        _track_thread(thread_id)
        return result
    except Exception as exc:
        return {
            "thread_id": thread_id,
            "status": "error",
            "question": "",
            "map_output": "",
            "error": str(exc),
        }


def get_status(thread_id: str) -> dict:
    """Read current checkpoint state without invoking/resuming anything."""
    try:
        config = {"configurable": {"thread_id": thread_id}}
        state = app.get_state(config)
        if not state.values:
            return {
                "thread_id": thread_id,
                "status": "not_found",
                "question": "",
                "map_output": "",
                "error": "",
            }
        return _result_shape(thread_id, state)
    except Exception as exc:
        return {
            "thread_id": thread_id,
            "status": "error",
            "question": "",
            "map_output": "",
            "error": str(exc),
        }


def submit_answer(thread_id: str, answer: str) -> dict:
    """Resume a paused run with the human's answer. Returns status dict."""
    try:
        config = {"configurable": {"thread_id": thread_id}}
        app.invoke(Command(resume=answer), config)
        state = app.get_state(config)
        return _result_shape(thread_id, state)
    except Exception as exc:
        return {
            "thread_id": thread_id,
            "status": "error",
            "question": "",
            "map_output": "",
            "error": str(exc),
        }
