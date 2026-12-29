# Andon Cord


<p align="center">
  <img width="220"  alt="Logo IA Intelligence artificielle Professionnel Violet et Bleu" src="https://github.com/user-attachments/assets/b1e430fd-91ee-459b-b01a-8d5282b4cc09" />
</p>

**An AI research team that knows the difference between "I can find that myself" and "only you can tell me that" and interrupts you only for the second kind.**

Most agent systems fail in one of two predictable ways: they ask permission for everything (exhausting, defeats the point of automation), or they guess at everything (confident, and quietly wrong whenever the missing fact was something only *you* knew). Andon Cord is built around a single, testable rule that decides which of those two things to do and it's tuned so it rarely has to interrupt at all.

> Named after the andon cord on a Toyota assembly line: any worker can pull it, and the whole line stops until someone helps. The rule is the point: pull it when you hit something you genuinely can't resolve alone, not because the job is slow or you're curious. A cord pulled for everything is a line that never runs.

---

## The rule

Before doing anything, the system checks one thing:

> *Is the fact I'm missing private to this person, their team, their budget, their priority or could a search answer it?*
> **Private → stop and ask, once.** **Searchable → never ask, just go find it.**

This single rule (`ASK_RULE`) is copy-pasted byte-identical everywhere it's used in the pipeline. It was never customized per domain — the entire point of this project is testing whether one rule, tuned on a handful of worked examples, actually generalizes.

## How it works

```mermaid
flowchart LR
    A[Brief] --> B[Scope]
    B -->|ambiguous?| C{needs_human?}
    C -->|yes| D[Ask — pause, freeze to disk]
    D -->|human answers| B
    C -->|no| E[Find + Extract]
    E --> F[Map]
    F --> G[Advise]
    G -->|strategic choice unresolved?| H{needs_human?}
    H -->|yes| I[Ask again — pause]
    I -->|human answers| G
    H -->|no| J[Done: plan]
```

Six stages, two independent points where the system can pause:

1. **Scope** reads the brief, decides if something is ambiguous in a way only the requester can resolve. If so, it stops here, the cheapest possible place, before any work is wasted.
2. **Find** searches the web for each sub-question.
3. **Extract** pulls claims from search results, each with a real source and a supporting quote, tagged with a calibrated confidence level (strong / suggestive / thin).
4. **Map** organizes claims into three buckets: **Agreed**, **Contested**, **Thin evidence** plus a self-check pass (a second, cheap LLM call that reviews the first draft against the original claims and corrects real miscategorizations).
5. **Advise** : turns the map into a plain-language explanation and a set of options with tradeoffs.
6. A second, independent application of the same rule: if choosing between those options depends on a private priority that hasn't been settled yet, **Advise pauses too** : a genuinely different question than Scope's, not a repeat of it. If the priority was already given earlier in the conversation, it's reused, and Advise produces a concrete plan without asking again.

When the system pauses, the whole run freezes to a SQLite checkpoint. You can close your laptop and come back tomorrow answering the question resumes the run from exactly where it stopped, with nothing re-done.

## Proof: one question changes everything downstream

Same brief *"Should our team switch from REST to gRPC?"* run twice: once answered normally, once with the cord forcibly disabled.

**Answered** ("main concern is onboarding new hires quickly"): the report leans entirely on learning-curve and onboarding-difficulty claims, and the final plan is built around that priority.

**Forced silent:** Scope still formed sub-questions oriented around the brief's private ambiguity (team size, latency needs) — but since those facts don't exist on the public web, Extract returned **zero claims**, and Map had nothing to work with. Not a worse report — no usable report at all.

This is the strongest evidence in the project that skipping the cord isn't just a quality tax. On some briefs, it's total failure.

## Results

Tested across three structurally different domains — the same `ASK_RULE`, unmodified between them:

| Domain | Briefs | Correct (ask/don't-ask) | False positives | False negatives |
|---|---|---|---|---|
| Engineering (build-vs-adopt decisions) | 10 | 7/10 | 0 | 3 |
| + Project management / prioritization | +5 | 5/5 (new) | 0 | 0 |
| + Competitive research | +4 | 2/4 (new) | 0 | 2 |
| **Combined, after one targeted fix** | **19** | **15/19** | **0** | **4** |

**Zero false positives held across every domain and every revision.** For an interrupt-based system, that's the metric that matters most — a false interrupt costs the human's attention; a false silence merely leaves an assumption stated in plain text (`interpretation`), which is recoverable.

The one fix that improved 13/19 → 15/19: a single new worked example addressing imperative-phrased requests with missing referents ("Do a competitive comparison for our product") — a genuinely different failure pattern than the existing "should I/we" examples covered. It was added alone, tested immediately, and caused zero regressions — a deliberate contrast with an earlier attempt that bundled two changes at once and dropped the score from 7/10 to 5/10 by diluting the model's attention on already-working examples.

## Known limitations

Stated plainly, not hidden:

- **One specific brief pattern remains unaddressed**: question-phrased requests where the private fact is one level more indirect (e.g., "should we position on price or features?" — the private fact is the requester's own product's cost structure, not their team's constraints). Identified, logged, deliberately not yet fixed to avoid further hand-tuning against a self-authored eval set.
- **Map's cross-claim reasoning shows real run-to-run variance** — it correctly caught a genuine contested pair on some runs and missed an equally clear one on another, before a critic pass was added. The critic is validated against a synthetic forced error, but Map's first-pass consistency is still imperfect.
- **A schema-consistency edge case was observed once and not reproduced on demand** — an Advise response where `needs_human=False` should guarantee a populated plan, but returned empty once. Three follow-up attempts didn't reproduce it. Rather than chase a non-deterministic case further, permanent consistency checks were added that will surface it loudly if it recurs, instead of letting it fail silently.
- **Extract's `confidence` field cannot register "contested"** — by architecture, not bug. Each Extract call only sees one sub-question's search results, so it structurally cannot detect a contradiction with a claim from a different sub-question. Contestation is correctly detected instead at the Map stage, which sees all claims together.

## Design decisions (and why)

- **Strict-mode Pydantic schemas everywhere** — no defaults, no `Optional`, no numeric constraints. Groq's constrained-decoding mode rejects these keywords outright; the fix (`method="json_schema", strict=True`) was discovered the hard way and is now applied uniformly, including to an Ollama fallback provider.
- **Only two functions ever call `interrupt()`** — never inside a node that also does search or an LLM call. A paused LangGraph step re-runs from its first line on resume; interrupting mid-work would mean redoing a web search and an LLM call just to reach the same pause point again.
- **One rule, reused at two separate decision points** (Scope and Advise) rather than two different rules. This was deliberately tested, not assumed: both branches (asking when new information is genuinely needed, and correctly staying silent when a prior answer already covers it) were confirmed working on real briefs, at both the internal graph level and over the live HTTP API.
- **Free, keyless-where-possible by design.** Groq's free tier (no credit card) is the default runtime model, with a local Ollama fallback for offline iteration — kept deliberately reproducible for anyone reviewing this project.

### Considered and rejected

- **Google's Deep Research API** — a legitimate, well-resourced tool for open-ended research, but a black box: no visibility into *why* it interrupts, no way to point at an auditable rule, and no way to eval it against a labeled brief set the way this project's `ASK_RULE` is measured. Using it would have replaced the actual engineering contribution of this project, not extended it.
- **PaperBanana-style diagram generation** — solves a real but different problem (turning academic papers into publication-quality figures). The one genuinely transferable idea — a generate-then-critique loop — was adapted in a much smaller form as Map's critic pass, rather than adopting the tool itself.

## Setup

```bash
uv init andon-cord --python 3.12
cd andon-cord
uv add langgraph langgraph-checkpoint-sqlite langchain-groq groq ddgs pydantic python-dotenv rich
```

Get a free Groq API key at [console.groq.com/keys](https://console.groq.com/keys) — no credit card required — and put it in `.env`:

```
GROQ_API_KEY=your-key-here
```

Optionally, for a fully offline fallback, pull a local model via [Ollama](https://ollama.com):

```bash
ollama pull llama3.1:8b
```

and set `MODEL_PROVIDER=ollama` / `OLLAMA_MODEL=llama3.1:8b` in `.env`.

### Run it

```bash
PYTHONPATH=. uv run python -m src.main run "Should our team switch from REST to gRPC?"
PYTHONPATH=. uv run python -m src.main inbox
PYTHONPATH=. uv run python -m src.main answer <thread_id> "your answer here"
```

Or via the HTTP API (`src/api.py`, FastAPI):

```
POST /briefs            {"brief": "..."}
GET  /briefs/{thread_id}
POST /briefs/{thread_id}/answer   {"answer": "..."}
```

### Evaluate it

```bash
PYTHONPATH=. uv run python tools/test_scope.py   # Scope-only ask/don't-ask accuracy
PYTHONPATH=. uv run python tools/askrate.py       # full-pipeline accuracy
PYTHONPATH=. uv run python tools/compare.py       # ask vs. forced-silent, side by side
```

See `docs/FAILURE_LOG.md` for the full, honest build history — every bug found, every prompt experiment (including the ones that failed), and the reasoning behind each fix.
