# Project Brief: Andon Cord (MVP) — Domain-Agnostic Research Assistant with On-Demand Human Input

## For the coding agent
Build exactly the scope below. Do not add Rank, Advise, framework-routing (SWOT/Porter's/etc.),
multi-source routing beyond one search function, or a second domain — those are deliberately
deferred until this slice is working and measured. If something in this brief is ambiguous,
make the most reasonable assumption, state it in a comment, and keep going — don't stop to ask
unless it blocks correctness.

## 1. One-sentence pitch
An AI research team that knows the difference between "I can find that myself" and "only you
can tell me that" — and interrupts you only for the second kind, batched into one pause.

## 2. Scope for this build (MVP — 4 stages, not 6)
```
Scope   → clarify the angle + detect the one ambiguity only the human can resolve
Find    → web search on the sub-questions
Extract → pull claims from search results, with source + a short quote/snippet
Map     → render a landscape: what's agreed, what's contested, what's thin evidence
```
No Rank stage. No Advise stage. No framework selection. One researcher is fine for the MVP —
parallelism (2 researchers via `Send`) can come after the single-researcher path works.

## 3. Model note — read before writing `config.py`
Two separate models are in play here, don't conflate them:
- **Coding agent model:** MiMo V2.5, via OpenCode — writes this project's code. Has no bearing
  on the app's own architecture.
- **Runtime model:** the LLM the FINISHED app calls at runtime for Scope/Extract/Map structured
  output. Not yet decided (options: Groq free tier as in the original spec, OpenAI, Anthropic,
  a local model, etc.) — leave this as an explicit `TODO` in `config.py`, gated behind
  `require_keys()`, so the project runs against whichever key is available at build time.

Whatever runtime model gets picked, apply the same lesson the original spec learned the hard
way with Groq's `gpt-oss-120b`: don't assume default tool-use-based structured output works —
verify with a trivial call first, and prefer `method="json_schema", strict=True` (or that
provider's equivalent) from the start rather than as a later patch. `tools/selftest.py` (step 8)
is where this gets checked empirically, regardless of which runtime model ends up chosen.

### Working well with MiMo V2.5 as the coding agent
MiMo V2.5 is a compact/efficient model (128K context per its published spec, not the 1M figure
some multimodal-variant pages quote — treat context budget conservatively). Practical
consequences for how to drive OpenCode with it:
- Feed this brief to it one numbered step (§9) at a time, not all at once — ask it to stop and
  report after each step, exactly as §9 already specifies. A compact model does better staying
  inside one file/one concern per turn than holding the whole architecture in view at once.
- After each step, have it re-read the specific schema/prompt text above rather than relying on
  what it generated three steps ago from memory — re-pasting the relevant §4/§5/§6 snippet into
  the next prompt costs little and avoids drift.
- If it starts adding scope not in this brief (Rank, Advise, framework routing, a second domain),
  redirect it back to §9's stated order explicitly — compact coding models can be eager to
  "helpfully" expand scope unprompted.

Strict-mode rule for every Pydantic model below: every field required, no defaults, no Optional,
no numeric constraints (min/max). Where a field is sometimes empty, use `""` and describe why in
the field's description string — do not use `Optional[str]`.

## 4. Schemas (`src/state.py`)

```python
from typing import Annotated, TypedDict
import operator
from pydantic import BaseModel, Field

class Plan(BaseModel):
    interpretation: str
    # one sentence including the assumption made, if anything was unclear
    sub_questions: list[str]
    # 2-3 questions, each answerable by one web search, different angles
    needs_human: bool
    # TRUE only if the missing fact is private to the requester (their constraint,
    # their priority, their situation) — never true for something searchable
    question: str
    # single question, one sentence, naming the exact choice to settle; "" if needs_human is False

class Claim(BaseModel):
    text: str            # the claim itself, in your own words
    source_title: str
    source_url: str
    quote: str            # short supporting snippet from the source, verbatim, under ~25 words
    confidence: str       # "strong" | "suggestive" | "contested" | "thin" — describe each in the
                          # field description since no enum constraints are allowed in strict mode

class ResearchTask(TypedDict):
    index: int
    question: str
    brief: str
    interpretation: str
    clarifications: list[dict]

class ResearchState(TypedDict, total=False):
    brief: str
    interpretation: str
    sub_questions: list[str]
    needs_human: bool
    question: str
    claims: Annotated[list[dict], operator.add]
    clarifications: Annotated[list[dict], operator.add]
    map_output: str
```

Clarification dict shape: `{"asked_by": str, "text": str, "answer": str}`.

## 5. The ASK_RULE — domain-agnostic, byte-identical wherever it's used

This is the core mechanic. Paste it identically into every prompt that needs it. Do not
customize per domain — the goal of this MVP is to test whether ONE version of this generalizes.

```
You may pull the andon cord: stop the line and ask the human one question. The human is the
slowest, most expensive tool you have, and while they think, nobody works.

One test decides it. Is the thing you are missing a fact about THIS person's own situation —
their constraint, their priority, their goal — one that exists nowhere on the public web? Only
they can tell you that, so pull the cord. Anything a search engine could answer is never a
reason to pull it, however badly you want the number.

The concrete check: read the brief for a word or phrase that silently assumes something about
the requester's own world without stating it — "our," "should I," "is it worth it," "for my
case" — these often hide a private constraint (budget, team size, timeline, risk tolerance,
existing commitments) that changes the answer completely.

Pull the cord: "Should I switch to gRPC" → for what team size, what latency requirement, what
existing infra? / "Is LangGraph worth it for this" → for a one-off project or something you'll
maintain for years?
Do not pull the cord: "What are gRPC's tradeoffs vs REST?" ← public, go search / "Does LangGraph
support checkpointing?" ← public, just look it up / "How long should the report be?" ← a
preference, not a blocker.

A public fact you could not find is a finding, not a question. Write "the sources do not settle
this" and move on.

If you do not pull the cord, make the most sensible assumption and state it in `interpretation`.
Never ask two questions. Ask at most one, in one sentence, naming the exact choice you need
settled.
```

## 6. Prompts (`src/prompts.py`)

`SCOPE_PROMPT` = role + {brief} + {clarifications} + "split into 2-3 sub-questions" + ASK_RULE
+ this closing line: "If you already have an answer from the human above, use it and do not ask
again."

`EXTRACT_PROMPT` = "Using only the search results below, pull out claims. Cite exact source and
a short verbatim quote. If a claim's confidence is unclear, say so in the confidence field
rather than guessing. Don't add facts not present in the results." + {question} + {results}

`MAP_PROMPT` = takes all claims across all sub-questions, and outputs a Mermaid-compatible
markdown structure organized into three buckets: "Agreed" (claims multiple sources support),
"Contested" (claims that conflict), "Thin evidence" (confidence == "thin" or few sources).
Output should be renderable as a simple Mermaid flowchart or a plain markdown outline — pick
whichever is simpler to get working first; a nested markdown list is an acceptable MVP fallback
if Mermaid generation proves unreliable.

## 7. Interrupt mechanism (`src/cord.py`, `src/graph.py`)

Reuse the design from the original spec unchanged:
- Only the ask-step calls `interrupt()` — never inside a node that also does search or an LLM
  call, because a paused step re-runs from the top on resume (this wastes the search + LLM call
  redoing work just to reach the same pause point).
- On resume, the human's answer is saved as a clarifications entry, and control flows back to
  Scope to re-plan with it — not forward with stale sub_questions.
- SQLite checkpointer (`langgraph-checkpoint-sqlite`) so a run can be closed and resumed later.
- A loop guard: cap re-planning at 2 rounds per run.

## 8. Eval set (`data/briefs.json`) — domain: build-vs-buy / adopt-vs-skip tech decisions

Write these as a JSON list. Each entry needs: `id`, `brief` (the text), `should_ask` (bool, your
hand-labeled ground truth), and `expected_ambiguity` (a short string describing what a *correct*
clarifying question would target, or `""` if `should_ask` is false). These labels are what makes
`tools/askrate.py` meaningful later — write them honestly, before seeing what the model outputs.

1. "Should I use LangGraph's checkpointing or roll my own with a database for pause/resume
   state?" → should_ask: true → expected_ambiguity: "one-off project vs long-term maintained,
   and whether swapping the underlying framework later matters"
2. "What are the tradeoffs between REST and gRPC?" → should_ask: false (purely searchable)
3. "Should our team switch from REST to gRPC?" → should_ask: true → expected_ambiguity: "team
   size, existing latency requirements, current infra investment"
4. "Is self-hosting Postgres cheaper than a managed service like RDS?" → should_ask: true →
   expected_ambiguity: "expected scale/traffic, whether the team has ops capacity, risk
   tolerance for downtime"
5. "What is the difference between SQL and NoSQL databases?" → should_ask: false
6. "Should I adopt TypeScript for this project?" → should_ask: true → expected_ambiguity:
   "team size and experience, project lifespan, whether it's a solo prototype or shared codebase"
7. "What's the current state of the art in vector databases?" → should_ask: false
8. "Should I use a monorepo or separate repos for my microservices?" → should_ask: true →
   expected_ambiguity: "team size, deployment independence needs, how many services exist today"
9. "How does OAuth 2.0 differ from OAuth 1.0?" → should_ask: false
10. "Is it worth migrating our CI from Jenkins to GitHub Actions?" → should_ask: true →
    expected_ambiguity: "current pain points, team's GitHub usage elsewhere, migration effort
    tolerance vs current stability"

## 9. Build order (do in this order, stop and report after each numbered step)

1. `src/state.py` — schemas above.
2. `src/prompts.py` — ASK_RULE + the three prompts above.
3. `src/config.py` — model setup, structured-output binding (see §3), token budget knobs.
4. Test the Scope prompt ALONE against all 10 eval briefs (no graph yet) — print
   interpretation/needs_human/question for each, compare against `should_ask`/`expected_ambiguity`
   by hand. Do not proceed to step 5 until this is getting most of the 10 right. If it's not,
   iterate the ASK_RULE's worked examples before building anything downstream.
5. `src/search.py` — one web search function, never raises, returns [] on failure.
6. `src/cord.py` + `src/graph.py` — wire Scope → interrupt-if-needed → Find → Extract → Map.
7. `src/human.py` + a minimal CLI (`run "<brief>"`, `answer "<text>"`) — thread/checkpoint mgmt.
8. `tools/selftest.py` — schema validation, prompt placeholder check, search demo, checkpoint
   roundtrip, AND an explicit structured-output capability check for whichever runtime model
   gets chosen (call it with a trivial `Plan`-shaped request and confirm it actually returns
   valid structured output, not just prose or a 400).
9. `tools/askrate.py` — run all 10 briefs end-to-end, score against the hand-labels, print a
   table: correct-ask / correct-silent / false-positive / false-negative.
10. `tools/compare.py` — pick your best true-positive brief, run it twice (cord answered vs.
    cord forced silent), diff the two Map outputs.
11. `docs/FAILURE_LOG.md` — write down every real gotcha hit along the way, including whatever
    the chosen runtime model's actual structured-output behavior turned out to be, and anything
    notable about driving OpenCode/MiMo V2.5 through this build (scope creep it tried to add,
    places it needed the schema re-pasted, etc. — this is legitimate, citable engineering detail
    for your portfolio's README too).

Stop here. Rank, Advise, framework routing, multi-source search, and a second domain are next
phases — only start them once steps 1-11 are done and the numbers from step 9 are honest and
recorded.
