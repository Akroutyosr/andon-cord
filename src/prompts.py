# Paste this identically wherever needed — do not customize per domain,
# this MVP is explicitly testing whether one version generalizes.
ASK_RULE = """\
You may pull the andon cord: stop the line and ask the human one question. The human is the \
slowest, most expensive tool you have, and while they think, nobody works.

One test decides it. Is the thing you are missing a fact about THIS person's own situation — \
their constraint, their priority, their goal — one that exists nowhere on the public web? Only \
they can tell you that, so pull the cord. Anything a search engine could answer is never a \
reason to pull it, however badly you want the number.

The concrete check: read the brief for a word or phrase that silently assumes something about \
the requester's own world without stating it — "our," "should I," "is it worth it," "for my \
case" — these often hide a private constraint (budget, team size, timeline, risk tolerance, \
existing commitments) that changes the answer completely.

Pull the cord: "Should I switch to gRPC" → for what team size, what latency requirement, what \
existing infra? / "Is LangGraph worth it for this" → for a one-off project or something you'll \
maintain for years? / "Do a competitive comparison for our product" → which competitors matter \
to you, and what does your product do — neither is stated.
Do not pull the cord: "What are gRPC's tradeoffs vs REST?" ← public, go search / "Does LangGraph \
support checkpointing?" ← public, just look it up / "How long should the report be?" ← a \
preference, not a blocker.

A public fact you could not find is a finding, not a question. Write "the sources do not settle \
this" and move on.

If you do not pull the cord, make the most sensible assumption and state it in `interpretation`. \
Never ask two questions. Ask at most one, in one sentence, naming the exact choice you need \
settled."""


def build_scope_prompt(brief: str, clarifications: list[dict]) -> str:
    """Assemble the full Scope-stage user message."""
    parts = [
        "You are the lead of a small research team. Given the brief below, produce a Plan: "
        "interpret the brief (stating any assumption you make), decide whether you need a "
        "clarifying question from the human, and split the work into 2-3 sub-questions that "
        "each answerable by one web search.",
        "",
        f"Brief:\n{brief}",
        "",
    ]

    if clarifications:
        parts.append("Prior clarifications:")
        for c in clarifications:
            parts.append(f"Q: {c['text']}")
            parts.append(f"A: {c['answer']}")
        parts.append("")
    else:
        parts.append("No prior clarifications yet.\n")

    parts.append("Split the brief into 2-3 sub-questions, each answerable by one web search.\n")
    parts.append(ASK_RULE)
    parts.append("")
    parts.append(
        "If you already have an answer from the human above, use it and do not ask again."
    )

    return "\n".join(parts)


def build_extract_prompt(question: str, results: list[dict]) -> str:
    """Assemble the full Extract-stage user message. Returns one or more claims."""
    parts = [
        "Using only the search results below, pull out claims. Cite exact source and "
        "a short verbatim quote (under ~25 words) per claim. Don't add facts "
        "not present in the results.",
        "",
        "Confidence rules — apply these exactly:",
        '  "strong" — the source states this as settled fact, no hedging '
        '(no "typically," "often," "some suggest," "in many cases")',
        '  "suggestive" — the source hedges or frames this as one perspective '
        'among others ("typically," "often," "some studies show")',
        '  "contested" — another claim in these same results directly disagrees with this one',
        '  "thin" — this is the only source among your results that mentions this specific point',
        "",
        "Example (strong vs thin):",
        '  Result A: "TypeScript compiles to JavaScript and has no effect on runtime performance."',
        '  Claim → confidence: strong (stated as fact, no hedging, no other source disputes it)',
        "",
        '  Result B: "Some developers report TypeScript slows down prototyping for small projects."',
        '  Claim → confidence: thin (only one source mentions this, no corroborating evidence)',
        "",
        f"Question: {question}",
        "",
        "Search results:",
    ]

    for i, r in enumerate(results, 1):
        parts.append(f"\n{i}. {r.get('title', 'Untitled')}")
        parts.append(f"   URL: {r.get('url', '')}")
        parts.append(f"   Snippet: {r.get('snippet', '')}")

    return "\n".join(parts)


def build_map_prompt(all_claims: list[dict]) -> str:
    """Assemble the full Map-stage user message."""
    parts = [
        "Organize the following claims into three sections:",
        "",
        "## Agreed — claims that multiple sources support",
        "## Contested — claims that conflict with each other",
        "## Thin evidence — claims where confidence is 'thin' or only one source exists",
        "",
        "Output a plain nested markdown list (not Mermaid).",
        "",
        "Claims:",
    ]

    for i, c in enumerate(all_claims, 1):
        parts.append(f"\n{i}. {c.get('text', '')}")
        parts.append(f"   Source: {c.get('source_title', '')} ({c.get('source_url', '')})")
        parts.append(f"   Quote: {c.get('quote', '')}")
        parts.append(f"   Confidence: {c.get('confidence', '')}")

    return "\n".join(parts)


def build_map_critic_prompt(claims: list[dict], draft_map: str) -> str:
    """Assemble the Map critic prompt — checks for miscategorized claims."""
    parts = [
        "You are a fact-checker reviewing a Map output. Below are the original claims "
        "and the draft map. Check TWO things:",
        "",
        "1. Are there any two claims in the ORIGINAL list that directly disagree "
        "(one says X, another says not-X or a meaningfully opposing claim) that the "
        "draft placed in 'Agreed' or 'Thin evidence' instead of 'Contested'?",
        "",
        "2. Are there any claims placed in 'Contested' that don't actually have a "
        "real opposing claim in the original list (a false contest)?",
        "",
        "Original claims:",
    ]

    for i, c in enumerate(claims, 1):
        parts.append(f"  {i}. {c.get('text', '')}")

    parts.append("")
    parts.append("Draft map_output:")
    parts.append(draft_map)
    parts.append("")
    parts.append(
        "If both checks pass (no miscategorizations), set needs_revision to False "
        "and issues to empty string. If a real problem was found, set needs_revision "
        "to True and describe the specific claims and what's wrong in issues."
    )

    return "\n".join(parts)


def build_advise_prompt(
    brief: str, interpretation: str, map_output: str, clarifications: list[dict]
) -> str:
    """Assemble the full Advise-stage user message."""
    parts = [
        "You are a research advisor. The team has already scoped the question, searched "
        "the web, extracted claims, and organized them into a landscape map. Your job is "
        "to write a concise advisory response grounded specifically in the map_output's "
        "Agreed, Contested, and Thin-evidence sections — not generic advice.",
        "",
        f"Original brief:\n{brief}",
        "",
        f"Scope interpretation (what assumption was made):\n{interpretation}",
        "",
        f"Landscape map:\n{map_output}",
        "",
    ]

    if clarifications:
        parts.append("Prior clarifications:")
        for c in clarifications:
            parts.append(f"Q: {c['text']}")
            parts.append(f"A: {c['answer']}")
        parts.append("")
    else:
        parts.append("No prior clarifications yet.\n")

    parts.append(
        "Write your response as an Advice object with: explanation (2-4 sentences "
        "summarizing the landscape, referencing specific claims), options (each naming "
        "a direction plus its tradeoff, grounded in map_output), needs_human (whether "
        "choosing between options requires a private priority you can't infer), question "
        "(if needs_human is True, one question naming the exact priority to settle; "
        "otherwise empty string), and plan (concrete next steps conditioned on an "
        "assumption if needs_human is False, or empty string if needs_human is True).\n"
    )
    parts.append(ASK_RULE)
    parts.append("")
    parts.append(
        "Here, the private fact you might be missing is which option's tradeoff "
        "the requester actually cares more about — not a scoping detail, since that "
        "was already resolved before research began."
    )
    parts.append("")
    parts.append(
        "If you already have an answer from the human above, use it and do not ask again."
    )

    return "\n".join(parts)
