# Andon Cord

<p align="center">
  <strong>Research that only interrupts when it actually needs you.</strong>
  <br />
  An AI research team that knows the difference between <em>"I can find that myself"</em> and <em>"only you can tell me that"</em>
  and interrupts you only for the second kind.
</p>

<p align="center">
  <a href="https://github.com/Akroutyosr/andon-cord"><strong>GitHub</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Akroutyosr/andon-cord/issues"><strong>Issues</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5+-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Gemini-Search_Grounding-8E75B2" alt="Gemini Search Grounding" />
  <img src="https://img.shields.io/badge/License-MIT-4B63B6" alt="MIT License" />
</p>

---

> **Why the name?** Named after the *andon cord* on a Toyota assembly line: any worker can pull it, and the whole line stops until someone helps. The rule is the point: pull it when you hit something you genuinely can't resolve alone, not because the job is slow or you're curious. **A cord pulled for everything is a line that never runs.**
>
> **Headline result:** Across **19 labeled briefs** in 3 domains (baseline prototype), the same unmodified `ASK_RULE` hit **15/19 with `0` false positives**, never once interrupting when a web search could answer the question. *(Small self-authored set: treat as a directional signal, not a statistical benchmark.)*

## The rule (`ASK_RULE`)

Most agent systems fail in one of two predictable ways: they ask permission for everything (exhausting, defeats the point of automation), or they guess at everything (confident, and quietly wrong whenever the missing fact was something only you knew).

Before doing anything, Andon Cord applies one testable check:

> Is the fact I'm missing **private** to this person, their team, their budget, or their priority, or could a **search** answer it?  
> **Private →** stop and ask, once. **Searchable →** never ask, just go find it.

That exact rule (`ASK_RULE` in `server/prompts.ts`) is reused byte-identical at **two independent decision points** (`Scope` and `Advise`) rather than tuned per domain. The core experiment is whether one rule generalizes cleanly across unrelated briefs.

## How it works

```mermaid
flowchart LR
    A[Brief] --> B[Scope]
    B -->|private fact missing?| C{needs_human?}
    C -->|yes| D["Ask (pause, save to disk)"]
    D -->|human answers| B
    C -->|no| E[Find + Extract]
    E --> F["Map + Critic"]
    F --> G[Advise]
    G -->|strategic choice unresolved?| H{needs_human?}
    H -->|yes| I["Ask again (pause, save to disk)"]
    I -->|human answers| G
    H -->|no| J["Done: plan"]
```

Five stages, two independent points where the run can pause:

1. **Scope** reads the brief and decides if something is ambiguous in a way only the requester can resolve. If so, it stops here (the cheapest possible place) before any web search runs.
2. **Find** runs parallel Google Search queries for each sub-question.
3. **Extract** pulls claims from those search results, each tied to a verified source URL, a supporting quote, and a calibrated confidence level (`strong` / `suggestive` / `thin`).
4. **Map (+ Critic)** sorts all claims into **Agreed**, **Contested**, and **Thin evidence**, then runs a self-check review pass (when at least 3 claims exist) that compares the draft map against the original claims and corrects real miscategorizations.
5. **Advise** turns the map into a plain-language explanation and a set of options with tradeoffs. It applies the exact same `ASK_RULE` a second time: if choosing between options depends on a private priority that hasn't been settled yet, it pauses again with a genuinely different question than `Scope`'s. If that priority was already given earlier, it reuses it and produces a concrete plan without asking again.

When a run pauses, its full state is saved to disk (`data/threads.json` in this web app, or a SQLite checkpoint in the original Python/LangGraph backend). You can close your browser and come back later: answering the question resumes from exactly where it stopped without redoing completed searches.

## What Andon Cord does

- **Scoped autonomy (`Scope`)**: Breaks a brief into 2–3 searchable sub-questions, records its plain-text assumption (`interpretation`), and pauses only when a private constraint is missing.
- **Calm human-in-the-loop pauses**: One plain-language question at a time, with quick-reply chips, a *"Not sure, use your best judgment"* escape hatch, and Enter-to-send.
- **Live web grounding**: Parallel Google Search queries extract claims tied to verified source URLs and quotes, with calibrated confidence (`strong` / `suggestive` / `thin`).
- **Three-column evidence map + critic pass**: Sorts claims into **Agreed**, **Contested**, and **Thin evidence** (desktop columns, mobile tabs) with an interactive balance bar and claim pinning, then runs a **Map Critic** self-check to catch missed disagreements or false contests.
- **Interactive advice & inline plan tailoring**: Returns a landscape summary, 2–3 trade-off options (`A` / `B` / `C`), and a concrete plan. Picking an option updates **Your plan** in place without wiping the map, with instant Plan A/B/C switching.
- **Transparent "How it got here" trace**: A collapsed-by-default drawer exposes the scope assumption, sub-questions searched, every pause/answer, and whether the Map Critic revised or skipped review, plus a **"Not quite?"** button to correct the assumption and re-run from `Scope`.
- **Guided context, starter briefs, SSE & export**: Optional context chips (`Situation`, `Priority`, `Constraints`), interactive pullable cord examples, domain starter briefs, live Server-Sent Events (`EventSource`) with polling fallback, stop/cancel, recent-brief history with delete, `?brief=` permalinks, and Markdown copy/download.

## Proof: one question changes everything downstream

From the original prototype's side-by-side experiment on *"Should our team switch from REST to gRPC?"*:

- **Answered** (*"main concern is onboarding new hires quickly"*): The report leaned on learning-curve and onboarding claims, and the final plan was built around that priority.
- **Forced silent**: `Scope` still formed sub-questions oriented around the brief's private ambiguity (team size, latency needs), but since those facts don't exist on the public web, `Extract` returned zero claims and `Map` had nothing to work with. *Not a worse report. No usable report at all.*

### Baseline benchmark (`ASK_RULE` prototype)

Measured on the original Python/LangGraph [`Akroutyosr/andon-cord`](https://github.com/Akroutyosr/andon-cord) baseline across three structurally different domains, with the exact same `ASK_RULE` unmodified between them:

| Domain | Briefs | Correct (ask / don't-ask) | False positives | False negatives |
| --- | :---: | :---: | :---: | :---: |
| Engineering (build-vs-adopt decisions) | 10 | 7/10 | 0 | 3 |
| + Project management / prioritization | +5 | 5/5 | 0 | 0 |
| + Competitive research | +4 | 2/4 | 0 | 2 |
| **Combined (after 1 targeted fix)**\* | **19** | **15/19** | **0** | **4** |

*\*Note: Individual domain rows above reflect the initial per-domain run snapshots (which sum to 14/19 and 5 false negatives) as originally logged in the backend repo; the combined row reports the post-fix total (`15/19`, `0` FP, `4` FN) after adding the imperative-brief example. Re-run `npm run eval:scope` to measure the current TypeScript/Gemini port directly.*

**Zero false positives held across every domain and revision.** For an interrupt-based system, that's the metric that matters most: a false interrupt costs human attention, while a false silence merely leaves an assumption stated plainly in `interpretation`, which is recoverable via the **"Not quite?"** editor.

> **Why `13/19 → 15/19` worked (and why an earlier change didn't):** Adding a single worked example for imperative briefs with missing referents (*"Do a competitive comparison for our product"*) fixed that failure pattern with zero regressions. An earlier attempt that bundled two changes at once dropped engineering accuracy from `7/10` to `5/10` by diluting attention on already-working examples. To re-run the same 19-brief benchmark against this TypeScript/Gemini port, run `npm run eval:scope` (requires `GEMINI_API_KEY`).

## Architecture

```mermaid
flowchart TB
    U["User"]

    subgraph FRONT["Frontend · React 19 + Vite"]
        UI["Hero · Working · Paused · Done"]
        TRACE["Assumption Editor & Trace Drawer"]
        PARSE["mapParser.ts<br/>Section split + URL guard"]
        LS["localStorage<br/>Recent briefs & active thread"]
        UI --> PARSE
        UI --> TRACE
        UI <--> LS
    end

    subgraph BACK["Backend · Express"]
        API["REST + SSE API<br/>Rate limits · 32KB cap · Security headers"]
        SCOPE["1. Scope<br/>Sub-questions + ASK_RULE"]
        EXTRACT["2. Find + Extract (Parallel)<br/>Search grounding + URL allowlist"]
        MAP["3. Map + Critic<br/>Agreed / Contested / Thin review"]
        ADVISE["4. Advise<br/>Options + ASK_RULE + plan"]
        CACHE["Normalized Brief Cache<br/>15m TTL · Done runs only"]
        CTRL["AbortController Registry<br/>Max 5 concurrent runs"]

        API --> CACHE
        API --> SCOPE
        SCOPE --> EXTRACT --> MAP --> ADVISE
        API <--> CTRL
    end

    subgraph DATA["Persistence · Single-Node Store"]
        STORE[("data/threads.json<br/>Atomic writes · Cap 100")]
    end

    subgraph AI["External AI Services"]
        GEM["Gemini Interactions API<br/>(gemini-helium · store: false)"]
        SEARCH["Google Search Grounding"]
    end

    U <--> UI
    UI <-->|"REST + SSE stream<br/>(2.5s poll fallback)"| API
    SCOPE <--> GEM
    EXTRACT <--> GEM
    EXTRACT <--> SEARCH
    MAP <--> GEM
    ADVISE <--> GEM
    API <--> STORE
    SCOPE -.->|pause if private fact missing| STORE
    ADVISE -.->|pause or done| STORE
```

### Flow at a glance

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> running : POST /briefs
    running --> paused : ASK_RULE pulls cord (scope or advise)
    paused --> running : POST /briefs/:id/answer
    running --> done : Map + plan complete
    done --> running : Tailor option A/B/C (inline)
    done --> running : Correct assumption (from Scope)
    running --> error : Stop (/cancel), restart, or API error
    error --> idle : New brief
    done --> idle : New brief
```

## Engineering notes

- **One rule, two independent checkpoints**: `ASK_RULE` is shared byte-identical by `Scope` and `Advise`, capped at `MAX_REPLAN_ROUNDS = 2` so runs never enter an infinite question loop.
- **`Extract` cannot emit `"contested"` by architecture**: Each `Extract` call only sees one sub-question's search results, so it structurally cannot detect a contradiction from another sub-question. `CLAIM_LIST_SCHEMA` allows only `strong | suggestive | thin`; contestation is decided exclusively at `Map`, where all claims meet.
- **Smart critic skip & brief caching**: `Map Critic` skips automatically when fewer than 3 claims exist (shown honestly in the trace drawer), and identical completed zero-clarification briefs hit a 15-minute normalized cache (fresh UUID clone, zero repeat LLM calls).
- **Source URL allowlisting**: Every `source_url` returned by `Extract` must match an exact URL from Google Search grounding annotations and pass `http:` / `https:` validation on both server and client.
- **Real-time SSE with graceful fallback**: `GET /briefs/:thread_id/stream` pushes stage updates instantly over Server-Sent Events with 15s keep-alive pings and falls back to 2.5s polling if disconnected.
- **Consistency guard & crash recovery**: An earlier prototype run once returned `needs_human=false` with an empty `plan` (never reproduced across three retries). Rather than chase a non-deterministic case silently, `runAdviseInternal` logs a loud consistency warning if it ever recurs. Writes to `data/threads.json` use temp-file + atomic rename (capped at 100 threads), and orphaned `"running"` threads recover cleanly to `"error"` on server startup.
- **Cooperative cancellation & concurrency caps**: Active runs track an `AbortController` so **Stop** halts downstream stages immediately. `MAX_CONCURRENT_RUNS = 5` returns `503` when saturated, and duplicate answers against a running or errored thread return `409 Conflict`.
- **Hardened public API**: Full UUID thread IDs, `32kb` JSON cap, input length limits, security headers (`nosniff`, `strict-origin-when-cross-origin`, `Permissions-Policy`), and per-IP sliding-window rate limiters.

### Considered and rejected

- **Google's Deep Research API**: A strong turnkey tool for open-ended research, but a black box: no visibility into *why* it interrupts, no auditable rule to point at, and no way to eval it against a labeled brief set like `ASK_RULE`. Using it would have replaced the actual engineering contribution of this project, not extended it.
- **PaperBanana-style diagram generation**: Solves a different problem (publication-grade figures for academic papers). The one transferable idea (a lightweight generate-then-critique loop) was adapted directly into the `Map Critic` pass instead.

### Known limitations (stated plainly)

- **Indirect private facts**: Question-phrased briefs where the private fact sits one level deeper (e.g., *"Should we position on price or features?"*, where the missing fact is the product's cost structure) remain a logged gap to avoid over-tuning against a small authored eval set.
- **First-pass `Map` variance**: Cross-claim reasoning can vary run-to-run; the `Map Critic` pass reduces miscategorizations, though first-pass consistency isn't perfect.
- **Single-node persistence**: `data/threads.json` resets on ephemeral serverless filesystems. For multi-instance hosting, swap `loadStore` / `saveStore` in `server/andonPipeline.ts` for PostgreSQL or Firestore and move rate-limiter buckets to Redis.
- **In-flight cancel latency**: `AbortController` stops downstream stages cleanly, though the single Gemini HTTP call already in flight may still finish in the background.

## Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react` |
| Backend | Node.js, Express 4, `tsx` (dev, tests & eval), `esbuild` (production bundle) |
| AI & Search | `@google/genai` Interactions API (`gemini-helium`) + Google Search grounding |
| Transport | Server-Sent Events (`/stream`) with automatic REST polling fallback |
| Persistence | Atomic JSON store (`data/threads.json`, git-ignored) + browser `localStorage` |
| Testing & CI | `node:test` + `node:assert/strict`, GitHub Actions (`.github/workflows/ci.yml`) |

## Project structure

```text
andon-cord/
├── .github/workflows/ci.yml        # Automated lint, test & production build checks
├── server.ts                       # Express entrypoint, SSE stream, security headers & rate limits
├── server/
│   ├── andonPipeline.ts            # 5-stage engine, schemas, cache, pub/sub, AbortController & JSON store
│   ├── prompts.ts                  # Byte-identical ASK_RULE and stage prompt builders
│   └── eval/
│       └── askRuleEval.ts          # 19-brief multi-domain ASK_RULE evaluation harness
├── src/
│   ├── App.tsx                     # SSE/polling state machine, ?brief= sync & lifecycle handlers
│   ├── types.ts                    # Shared TypeScript contracts
│   ├── index.css                   # Andon Cord design tokens & glass surface utilities
│   ├── components/andon/           # TopBar, HeroView, PullableCord, HomeOverview, RecentBriefs, WorkingView, PausedCard, DoneCanvas
│   ├── lib/                        # Status helpers & localStorage brief history
│   └── utils/
│       ├── mapParser.ts            # Safe markdown -> Agreed / Contested / Thin parser
│       └── mapParser.test.ts       # Unit tests (node:test)
├── .env.example
└── LICENSE
```

## Getting started

### Prerequisites

- Node.js (v20+) + `npm`
- A [Google AI Studio API key](https://aistudio.google.com/apikey)

### Setup & run

```bash
git clone https://github.com/Akroutyosr/andon-cord.git
cd andon-cord

npm install
cp .env.example .env    # add GEMINI_API_KEY (PORT defaults to 3000)
```

Start the dev server (Express API + Vite middleware on one port):

```bash
npm run dev             # open http://localhost:3000
```

Verify, evaluate, and build for production:

```bash
npm test                # map parser & URL sanitizer unit tests
npm run lint            # TypeScript type-check (tsc --noEmit)
npm run eval:scope      # run 19-brief ASK_RULE eval (requires GEMINI_API_KEY)
npm run build           # Vite client + esbuild server bundle
npm start               # run production bundle from dist/
```

## API overview

Authoritative validation and route logic live in `server.ts`. Highlights:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Simple health check (`{ "ok": true }`) |
| `POST` | `/briefs` | Start a new research run (or return a cached completed clone) |
| `GET` | `/briefs/:thread_id` | Poll thread status, stage, evidence map, advice, and trace metadata |
| `GET` | `/briefs/:thread_id/stream` | Subscribe to real-time SSE stage updates |
| `POST` | `/briefs/:thread_id/answer` | Resume a pause, tailor a plan, or pass `mode: "correct_assumption"` (`409` if running or errored) |
| `POST` | `/briefs/:thread_id/cancel` | Abort an active run and mark it stopped |

## Origin

This full-stack TypeScript app adapts the original Python/LangGraph backend ([`Akroutyosr/andon-cord`](https://github.com/Akroutyosr/andon-cord)), preserving its exact `ASK_RULE`, multi-stage pipeline, `Map Critic` pass, and pause/resume semantics while upgrading DuckDuckGo scraping to live Google Search grounding, adding SSE streaming, cooperative cancellation, caching, and a calm, accessible glass interface.

## Feedback welcome

- **Question discipline**: Does `ASK_RULE` pause at the right moments, or stay quiet when it should have asked?
- **Trace & assumption UX**: Does the *"Not quite?"* assumption editor and collapsed *"How it got here"* drawer build trust without adding clutter?
- **Evaluation**: How would you expand the 19-brief benchmark to catch indirect private facts without overfitting?

Feel free to open an issue or share ideas on how you'd use it in your own research workflow.

## License

[MIT](LICENSE) © 2026 Yosr Akrout

---

<p align="center">
  <strong>Built by Yosr Akrout</strong>
  <br />
  <sub>Personal project · Made for getting clear answers without endless back-and-forth</sub>
</p>
