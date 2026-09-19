from langgraph.types import interrupt

from src.state import ResearchState

MAX_REPLAN_ROUNDS = 2


def ask_scope(state: ResearchState) -> dict:
    """Pause for human input at the Scope stage.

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


def ask_advise(state: ResearchState) -> dict:
    """Pause for human input at the Advise stage.

    Same pattern as ask_scope — uses the shared clarifications list,
    distinguished by asked_by="advise".
    """
    payload = {"question": state["advice_question"]}
    answer = interrupt(payload)
    return {
        "clarifications": [
            {"asked_by": "advise", "text": state["advice_question"], "answer": answer}
        ]
    }
