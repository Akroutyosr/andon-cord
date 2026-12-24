import sqlite3

from langgraph.graph import END, START, StateGraph
from langgraph.checkpoint.sqlite import SqliteSaver

from src import cord
from src.config import (
    DB_PATH,
    MAX_TOKENS_ADVISE,
    MAX_TOKENS_EXTRACT,
    MAX_TOKENS_MAP,
    MAX_TOKENS_SCOPE,
    structured,
    make_llm,
)
from src.prompts import build_advise_prompt, build_extract_prompt, build_map_critic_prompt, build_map_prompt, build_scope_prompt
from src.search import web_search
from src.state import Advice, Claim, ClaimList, MapCritique, Plan, ResearchState


# ---------------------------------------------------------------------------
# Nodes
# ---------------------------------------------------------------------------

def scope_node(state: ResearchState) -> dict:
    """Scope stage: interpret the brief, decide whether to pull the cord."""
    prompt = build_scope_prompt(state["brief"], state.get("clarifications", []))
    llm = structured(Plan, MAX_TOKENS_SCOPE)
    plan: Plan = llm.invoke(prompt)
    return {
        "interpretation": plan.interpretation,
        "sub_questions": plan.sub_questions,
        "needs_human": plan.needs_human,
        "question": plan.question,
    }


def extract_node(state: ResearchState) -> dict:
    """Extract stage: search each sub-question, pull one or more claims from results."""
    all_claims: list[dict] = []
    for q in state.get("sub_questions", []):
        try:
            results = web_search(q)
            prompt = build_extract_prompt(q, results)
            llm = structured(ClaimList, MAX_TOKENS_EXTRACT)
            result: ClaimList = llm.invoke(prompt)
            all_claims.extend(c.model_dump() for c in result.claims)
        except Exception as e:
            print(f"[extract_node] failed for sub-question '{q}': {e}")
    return {"claims": all_claims}


def map_node(state: ResearchState) -> dict:
    """Map stage: organize claims, then run a critic pass to catch miscategorizations."""
    claims = state.get("claims", [])
    if not claims:
        return {
            "map_output": (
                "## No evidence found\n\n"
                "No claims could be extracted for this brief's sub-questions. This "
                "usually means the sub-questions were about private/internal facts "
                "rather than something searchable — often a sign the system should "
                "have asked a clarifying question instead of proceeding."
            )
        }

    # First pass
    prompt = build_map_prompt(claims)
    llm = make_llm(MAX_TOKENS_MAP)
    draft_map = llm.invoke(prompt).content

    # Critic pass (best-effort, never blocks the pipeline)
    try:
        critic_llm = structured(MapCritique, 400)
        critique: MapCritique = critic_llm.invoke(
            build_map_critic_prompt(claims, draft_map)
        )
        if critique.needs_revision:
            revised_prompt = build_map_prompt(claims) + (
                f"\n\nA reviewer flagged: {critique.issues}\n"
                "Revise the categorization accordingly."
            )
            revised = llm.invoke(revised_prompt).content
            return {"map_output": revised}
    except Exception:
        pass

    return {"map_output": draft_map}


def advise_node(state: ResearchState) -> dict:
    """Advise stage: write explanation, options, and optional follow-up question."""
    prompt = build_advise_prompt(
        state.get("brief", ""),
        state.get("interpretation", ""),
        state.get("map_output", ""),
        state.get("clarifications", []),
    )
    llm = structured(Advice, MAX_TOKENS_ADVISE)
    advice: Advice = llm.invoke(prompt)

    # Consistency checks
    if not advice.needs_human and not advice.plan.strip():
        print(
            "[INCONSISTENCY] needs_human=False but plan is empty. "
            f"Advice: explanation={advice.explanation!r} options={advice.options} "
            f"needs_human={advice.needs_human} question={advice.question!r} plan={advice.plan!r}"
        )
    if advice.needs_human and advice.plan.strip():
        print(
            "[INCONSISTENCY] needs_human=True but plan is non-empty. "
            f"Advice: explanation={advice.explanation!r} options={advice.options} "
            f"needs_human={advice.needs_human} question={advice.question!r} plan={advice.plan!r}"
        )

    return {
        "advice_explanation": advice.explanation,
        "advice_options": advice.options,
        "advice_needs_human": advice.needs_human,
        "advice_question": advice.question,
        "advice_plan": advice.plan,
    }


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

def route_after_scope(state: ResearchState) -> str:
    """Route to 'ask' if the cord should be pulled, else 'extract'."""
    if state.get("needs_human") is True and len(state.get("clarifications", [])) < cord.MAX_REPLAN_ROUNDS:
        if (state.get("question") or "").strip():
            return "ask"
        print(
            "[INCONSISTENCY] route_after_scope: needs_human=True but question is empty "
            "— proceeding to 'extract' instead of pausing."
        )
    return "extract"


def route_after_advise(state: ResearchState) -> str:
    """Route to 'ask_advise' if the cord should be pulled, else 'end'."""
    if state.get("advice_needs_human") is True and len(state.get("clarifications", [])) < cord.MAX_REPLAN_ROUNDS:
        if (state.get("advice_question") or "").strip():
            return "ask_advise"
        print(
            "[INCONSISTENCY] route_after_advise: advice_needs_human=True but advice_question is empty "
            "— proceeding to 'end' instead of pausing."
        )
    return "end"


# ---------------------------------------------------------------------------
# Graph
# ---------------------------------------------------------------------------

graph = StateGraph(ResearchState)
graph.add_node("scope", scope_node)
graph.add_node("ask", cord.ask_scope)
graph.add_node("extract", extract_node)
graph.add_node("map", map_node)
graph.add_node("advise", advise_node)
graph.add_node("ask_advise", cord.ask_advise)

graph.add_edge(START, "scope")
graph.add_conditional_edges("scope", route_after_scope, {"ask": "ask", "extract": "extract"})
graph.add_edge("ask", "scope")
graph.add_edge("extract", "map")
graph.add_edge("map", "advise")
graph.add_conditional_edges("advise", route_after_advise, {"ask_advise": "ask_advise", "end": END})
graph.add_edge("ask_advise", "advise")

app = graph.compile(checkpointer=SqliteSaver(sqlite3.connect(str(DB_PATH), check_same_thread=False)))
