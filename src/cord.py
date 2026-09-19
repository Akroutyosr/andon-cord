from langgraph.types import interrupt

from src.state import ResearchState

MAX_REPLAN_ROUNDS = 2


def ask_scope(state: ResearchState) -> dict:
    """Pause for human input. This is the ONLY node that calls interrupt().

    On first pass, interrupt() freezes the graph. On resume, it returns the
    human's answer string, which we store as a clarification entry.
    """
    payload = {"question": state["question"]}
    answer = interrupt(payload)
    return {
        "clarifications": [
            {"asked_by": "scope", "text": state["question"], "answer": answer}
        ]
    }
