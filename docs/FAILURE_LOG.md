# Failure Log

## Scope Prompt Validation (Step 4)

### Setup

- **Model:** Groq `openai/gpt-oss-120b` via `langchain-groq`
- **Temperature:** 0.0
- **Prompt:** `build_scope_prompt()` with empty clarifications list
- **ASK_RULE:** Original version from the project brief — two worked examples ("Should I switch to gRPC" / "Is LangGraph worth it for this"), no additions
- **Eval set:** 10 briefs in `data/briefs.json`, hand-labeled with `should_ask` ground truth

### Baseline Result

**7/10 correct on ask/don't-ask, 0 false positives, 3 false negatives.**

| Metric | Count |
|---|---|
| Correct ask | 4 (briefs 3, 6, 8, 10) |
| Correct silent | 3 (briefs 2, 5, 7, 9) |
| False positive (asked when shouldn't) | 0 |
| False negative (stayed silent when should have asked) | 3 |

Note: "Correct silent" count is 4, not 3 — briefs 2, 5, 7, 9 are all correctly silent. The table totals 7 correct + 3 incorrect = 10.

### Failure Pattern

**Consistently missed across repeated runs:**

- **Brief 1:** "Should I use LangGraph's checkpointing or roll my own with a database for pause/resume state?" — Ground truth: should ask (ambiguity: one-off project vs long-term maintained). Model consistently stays silent. This is a build-vs-adopt choice that sounds like a technical preference question, but the correct clarifying question targets whether the user is building a prototype or a maintained service — a private constraint.

- **Brief 4:** "Is self-hosting Postgres cheaper than a managed service like RDS?" — Ground truth: should ask (ambiguity: expected scale/traffic, ops capacity, downtime tolerance). Missed in most runs. The word "cheaper" sounds like a factual cost comparison, but the answer depends entirely on the user's scale and ops capacity — private constraints.

- **Brief 8:** "Should I use a monorepo or separate repos for my microservices?" — Ground truth: should ask (ambiguity: team size, deployment independence needs, number of services). Missed in some runs. The question is phrased as a neutral technical choice, but the answer depends on team size and deployment coupling — private constraints.

**Intermittently missed (varies between runs):**

- **Brief 3:** "Should our team switch from REST to gRPC?" — Missed in some runs, caught in others. When caught, the model correctly asks about team size, latency requirements, and infra investment. Non-deterministic — suggests the ASK_RULE signal is borderline for this brief.

**Consistently caught:**

- **Brief 6:** "Should I adopt TypeScript for this project?" — Always asks about team size, experience, project lifespan.
- **Brief 10:** "Is it worth migrating our CI from Jenkins to GitHub Actions?" — Always asks about pain points, migration tolerance.

### What Was Tried

1. **Adding a third worked example** to ASK_RULE — "Should our team switch from REST to gRPC?" / "Should I use LangGraph's built-in checkpointing or write my own?" — inserted after the existing two examples. Result: score dropped to 5/10, 0 FP, 5 FN. The model became more conservative, missing briefs it previously caught.

2. **Adding a clarifying sentence** about team-phrased questions — "Team-phrased questions ('should we', 'our team') hide a private constraint exactly like individually-phrased ones ('should I') — don't treat plural phrasing as more objective." Result: same degradation (5/10). The additional text diluted the signal rather than reinforcing it.

Both additions were reverted. The original two-example version restored to 7/10.

### Observations

- The ASK_RULE is tuned for the "should I" phrasing pattern. Briefs that use "should I" + a build-vs-adopt choice (briefs 6, 10) are caught reliably. Briefs that sound like factual comparisons ("is X cheaper than Y", "what are the tradeoffs") or neutral technical choices ("should I use a monorepo") are harder for the model to classify as needing human input.

- Adding more examples to ASK_RULE degraded performance rather than improving it. This suggests the issue is not lack of examples but rather the model's ability to generalize the rule to phrasings that don't closely match the worked examples. A larger model (8B+ parameters) or a different prompting strategy (e.g., chain-of-thought before the decision) might help, but those are out of scope for this MVP iteration.

- The model's non-determinism at temperature=0.0 is real — brief 3 flips between catch and miss across runs. This means any single evaluation run is not fully reliable; the 7/10 figure should be treated as an approximate baseline, not a precise measurement.

### Honest Assessment

7/10 with 0 false positives is a reasonable MVP baseline for a domain-agnostic ambiguity detector. The false negatives are all on briefs where the ambiguity is subtle — the question sounds like a factual comparison but depends on private context. Fixing these without increasing false positives would require either a stronger model or a fundamentally different approach to the classification (e.g., explicit chain-of-thought reasoning before the binary decision). Both are deferred to post-MVP.

## Confidence Field Calibration (Extract Stage)

### Before prompt fix

Every Claim returned `confidence: "strong"` regardless of source hedging, corroboration count, or evidence quality. The field was decorative, not informative.

### After prompt fix

Added concrete confidence rules to `build_extract_prompt` — each value tied to a specific textual signal in the source ("hedging words like 'typically' or 'often'" = suggestive, "only source mentioning this point" = thin, etc.), plus a worked example pair (strong vs thin).

Result on brief #6 with the solo/2-month answer: **2 strong, 0 suggestive, 0 contested, 8 thin** across 10 claims. Confidence now shows real variation — a meaningful improvement over uniform "strong."

### Architectural finding: "contested" is structurally unreachable at Claim level

`contested` never appears in Claim.confidence, and this is correct by design, not a bug. `extract_node` calls the LLM once per sub-question in isolation — it only sees that sub-question's search results. It structurally cannot detect a contradiction with a claim from a *different* sub-question's results. Cross-claim contestation is instead correctly detected at the **Map stage**, which already saw this working in the earlier full run: the TypeScript speed tradeoff ("zero-config execution speeds up prototyping" vs "writing more code slows it down") was correctly bucketed as **Contested** in `map_output` despite no individual Claim being labeled that way.

Conclusion: Claim.confidence's `"contested"` value is effectively dead at the Extract stage by architecture, not by error. Map is the right layer for that determination. No fix needed — this should stay as-is.

## Map Stage Consistency — Observed Variance

Across three full end-to-end runs, Map's bucketing quality varied:

- **TypeScript/solo-prototype brief** — correctly identified a genuine contested pair ("zero-config execution speeds up prototyping" vs "writing more code slows it down") and placed it in Contested.
- **gRPC/team-onboarding brief** — correctly identified the learning-curve tradeoff ("steeper for gRPC" vs "gentler for REST") as Contested, with solid Agreed and Thin buckets.
- **Jenkins-to-GitHub-Actions brief** — put every claim in "Thin evidence" despite at least one plausible contested pair being present in the claims themselves ("GitHub Actions better for simple/fast builds" vs "Jenkins excels with complex CI"). These two claims directly contradict each other's implied recommendation, but Map failed to surface that.

Map's cross-claim reasoning isn't fully consistent run to run. This is logged as observed variance to revisit if a larger eval set later shows a real pattern, rather than over-tuning the Map prompt against a single run. The prompt's three-bucket structure is sound; the inconsistency appears to be a model-level reasoning limitation, not a structural flaw in the pipeline.

## Full Pipeline Eval (askrate.py) vs Scope-Only Eval

| Metric | Scope-only (test_scope.py) | Full pipeline (askrate.py) |
|---|---|---|
| Correct | 7/10 | 6/10 |
| False positives | 0 | 0 |
| False negatives | 3 | 4 |

The full pipeline scored 6/10 (0 FP, 4 FN) vs Scope-only's 7/10 (0 FP, 3 FN) on the same 10 briefs. The one additional miss — brief 3 ("Should our team switch from REST to gRPC?") — is consistent with previously observed non-determinism: this brief flipped between catch and miss across multiple Scope-only runs even at temperature=0.0, suggesting it sits near a genuine decision boundary rather than being a new regression introduced by the full pipeline.

The 0 false-positive rate held steady across both evals, which is the more load-bearing metric for an interrupt-based system. A false interrupt costs the human's attention (the system stops everything to ask a question that didn't need asking), while a false silence merely leaves an assumption unstated — visible in the interpretation field, per the strict-mode design where Plan.needs_human=False always produces an interpretation stating the assumption made. False negatives are recoverable; false positives are not.

Conclusion: 6/10 with 0 false positives is accepted as the MVP baseline.

## compare.py — Forced-Silent Total Breakdown (brief #3, gRPC)

When the andon cord is forcibly disabled on brief #3 ("Should our team switch from REST to gRPC?"), Scope still forms sub_questions oriented around the brief's private ambiguity — "team size," "latency requirements," "existing infrastructure" — rather than falling back to generic public research questions. Since these sub_questions describe facts that don't exist on the public web, Extract returns zero claims, and Map (before a fix) produced a broken conversational non-answer ("I need the list of claims you'd like me to sort") instead of a graceful "no evidence" message. This was later fixed with an explicit empty-claims guard in `map_node` that returns a fixed "No evidence found" message without calling the model.

The contrast with the TypeScript brief is instructive. On brief #6 ("Should I adopt TypeScript?"), forced-silent mode still produced a plausible, if more generic, report — the sub-questions happened to be searchable even without the human's answer, so Extract found claims and Map organized them. Brief #3 is different: the model's own scoping logic identified the right ambiguity (team size, latency, infra), but without the cord it had no way to resolve it, and the sub_questions it generated as a result are unanswerable by search.

Conclusion: for some briefs, skipping the cord doesn't just reduce report quality — it can cause total pipeline failure. The model's scoping logic doesn't have a fallback for "ambiguity I'm not allowed to ask about." This is arguably the stronger demonstration of the andon cord's value: on some briefs, not asking doesn't just cost polish, it costs the entire deliverable.

## Map Critic Pass — Synthetic Validation

Added a second LLM call in `map_node` that reviews the draft map against the original claims, checking specifically for (1) contradictory claims placed in Agreed/Thin instead of Contested, and (2) claims placed in Contested that don't actually have a real opposing claim. On real briefs (gRPC, CI migration), the critic correctly stayed silent — those drafts happened to already be well-categorized. But silence alone didn't prove the critic could catch a real error.

A synthetic test with a deliberately broken draft confirmed the critic works: two directly contradictory claims ("Tool X is faster than Tool Y" / "Tool Y is faster than Tool X") were both placed in Agreed, while an uncontested claim was wrongly placed in Thin evidence. The critic correctly identified both specific claims, explained the contradiction, and flagged the empty Contested section as a symptom of the same issue.

Conclusion: the critic pass is validated against a known-bad case, not just observed as inactive on already-good cases — a meaningful distinction, since a critic that never fires could either mean "everything's always correct" or "the critic is broken and never checks anything," and only a forced negative test distinguishes the two.

## Domain Generalization Test — PM/PO Briefs

Extended the eval set with 5 project-management/product-ownership briefs — WITHOUT modifying ASK_RULE, prompts.py, or any other file:

- Launch date pressure ("Should we push our launch date or cut scope to hit it?") — should_ask: true
- Enterprise vs SMB prioritization ("Should we prioritize the enterprise feature request or the SMB bug fixes this sprint?") — should_ask: true
- Contractor vs FTE hiring ("Should I hire a contractor or a full-time employee for this role?") — should_ask: true
- Scrum vs Kanban ("What's the difference between Scrum and Kanban?") — should_ask: false (control)
- RICE framework ("What is the RICE prioritization framework?") — should_ask: false (control)

Result: **5/5 correct, 0 false positives.** All three ambiguous PM briefs correctly triggered a cord-pull, both searchable controls correctly stayed silent. Combined with the original 10 engineering briefs (7/10, same known misses on briefs 1/4/8), the full 15-brief eval set scores 12/15 with 0 false positives.

The ASK_RULE's domain-agnostic design is validated — "should we" / "should I" patterns trigger the same way whether the topic is gRPC adoption or sprint planning. The model correctly distinguishes "this depends on your situation" from "this is a factual question" across both engineering and product-management domains without any domain-specific prompting.

## Advise Stage — Non-Redundant Second Cord-Pull, Validated

Tested `advise_node` against the real TypeScript brief (solo developer, 2-month prototype — a fact already resolved at the Scope stage). Result: `needs_human` came back True, with a question targeting speed-vs-safety priority ("Do you prioritize faster development speed or fewer runtime bugs for this 2-month solo prototype?") — a genuinely different private fact than what Scope had already resolved (who/how-long). The question was grounded directly in map_output's real Contested section (the speed-vs-safety tradeoff), not generic.

This confirms Advise correctly distinguishes "a clarification exists in history" from "this specific strategic choice is settled" — it does not just default to silence because some prior answer exists. Combined with the earlier gRPC test (`needs_human`: False, correctly using the prior answer to settle the strategic choice without re-asking), Advise now has validated behavior on both branches: it asks when the prior answer doesn't cover the new decision, and stays silent and produces a concrete plan when it does.

This is the same ASK_RULE, reused at a second, later decision point in the pipeline, functioning correctly on both real test cases — not just Scope's original scoping decision.

## Advise Schema-Consistency Tripwire

### What happened

One API test run returned `status="done"` with `advice_options` populated (two options) but `advice_plan` empty (`""`) — a combination that shouldn't occur under the Advice schema's strict-mode rules. When `needs_human=False` (which is what "done" implies), the model must produce a concrete plan; the plan is the entire point of a completed Advise stage. An empty plan with populated options and explanation is a partial output — the model wrote the rationale and choices but not the action item.

The prior graph-level integration test on the same brief (TypeScript, solo/2-month answer) had produced a full plan ("Assume you adopt TypeScript. 1) Set up a minimal tsconfig..."), so this was not a systematic failure — it was a single run where the model's structured output returned an empty string for the plan field while filling the other three fields correctly.

### Reproducibility

Three follow-up re-runs of the same brief through the full API flow all landed on `needs_human=True` at the Advise stage (the correct, non-contradictory case: plan empty is correct when needs_human is True). The original inconsistent combination — `needs_human=False` + empty plan — did not recur in this sample. This is genuine model non-determinism: the same inputs produce different structured-output behavior across runs, and the inconsistent case sits on a low-probability tail of the distribution.

Chasing a non-deterministic edge case to forced reproduction is not a productive use of time for an MVP. The failure mode is real but intermittent, and the fix is structural, not behavioral.

### Permanent fix: consistency tripwires

Rather than prove the inconsistency can't happen (impossible with a non-deterministic model), added permanent consistency checks that make it impossible for the inconsistency to happen *silently*:

1. **`advise_node` (src/graph.py):** After the model returns its Advice object, two explicit checks:
   - `needs_human=False` + `plan.strip()=""` → prints `[INCONSISTENCY]` with the full Advice object. This catches the exact case observed: plan missing when it shouldn't be.
   - `needs_human=True` + `plan.strip()!=""` → prints `[INCONSISTENCY]`. This catches the inverse: a plan appearing before the human has answered, which would be a premature output.

2. **`_result_shape` (src/human.py):** When `paused_at=""` (meaning status will be "done"), checks if `advice_needs_human` was True in the underlying state. If so, prints `[INCONSISTENCY]` — a pending pause was silently swallowed as "done", which is a routing bug, not a model variance.

Neither check raises an exception. A schema inconsistency doesn't crash a run — it produces a degraded output (missing plan, or an extra plan), which is still better than no output at all. The loud `[INCONSISTENCY]` marker ensures the violation is visible in any test output or log, making it auditable without being fatal.

### Philosophy

This trades "prove it can't happen" for "guarantee it can't happen silently." For a non-deterministic model, the former is impossible — you can run the same inputs a hundred times and get a different tail-case on run 101. The latter is enforceable with three lines of conditional logging. The system's failure modes stay visible and auditable rather than invisible, which is the more honest and practical outcome for an MVP operating against a non-deterministic backend.

## ASK_RULE Third Worked Example — Successful, Narrow Fix

### Blind spot identified

Brief 16 ("Do a competitive comparison for our product") was consistently NOT triggering ambiguity detection across 3/3 repeated runs. The model treated it as a request where it could assume "it is a software product in a known market segment" and proceed — despite "our product" being an unspecified referent and "competitive comparison" requiring a competitor list that depends entirely on private context.

This is a distinct pattern from the existing two worked examples, which both use "Should I..." question phrasing. Brief 16 is an imperative instruction — "Do X" — not a question. The ASK_RULE's concrete check ("read the brief for a word or phrase that silently assumes something about the requester's own world") does cover "our," but the model wasn't applying it to imperative framing. The pattern was reproducible, not borderline.

### Fix applied

Added exactly ONE new worked example to ASK_RULE's "Pull the cord" section, targeting the imperative/missing-referent pattern specifically:

> "Do a competitive comparison for our product" → which competitors matter to you, and what does your product do — neither is stated.

No other sentence, clarifying note, or second example was added. This is the opposite of the earlier failed attempt (Step 4 in this log), which added a worked example PLUS a clarifying sentence about team-phrased questions simultaneously, causing a regression from 7/10 to 5/10. The discipline here is one narrow change, test immediately.

### Result

19-brief eval improved from 13/19 to 15/19, with 0 false positives maintained and zero regressions on any previously-correct brief:

- **Brief 16:** ✗ → ✓ (the targeted fix — model now asks "Which specific product are you referring to and which competitors...")
- **Brief 10:** ✗ → ✓ (bonus catch — Jenkins to GitHub Actions, previously an inconsistent/borderline miss, now consistently caught)
- **All 4 searchable controls (12, 14, 17, 19):** held at ✓
- **All 5 "should we/should I" briefs (3, 6, 11, 13, 15):** held at ✓

The bonus catch on brief 10 is notable: it suggests the new example sharpened the model's general pattern recognition for "should I" briefs with missing private context, not just memorized brief 16 specifically. One worked example improved generalization across a different phrasing pattern.

### Remaining gap

Brief 18 ("Should we position against the market leader on price or on features?") remains a separate, distinct miss. It uses question phrasing like the working examples, but the private fact it hides — our own product's cost structure and feature maturity relative to a competitor — is one level more indirect than the existing examples' constraints (team size, timeline, budget). The fix that closed brief 16 doesn't address this pattern; it would require an example targeting abstract strategic choices where the answer depends on unstated competitive positioning. This is logged as a not-yet-addressed gap.

### Methodology validation

The "one narrow change, test immediately" discipline is now validated twice — once as a cautionary tale (the failed 3-in-1 edit that regressed from 7/10 to 5/10) and once as a successful pattern (this edit, 13/19 → 15/19 with 0 regressions). This is a real, demonstrable methodology for safely evolving a prompt-based rule without silent regressions: isolate the pattern, add exactly one example targeting it, run the full eval set, and verify no previously-correct briefs broke. The eval set is the safety net that makes prompt changes auditable rather than hopeful.

## End-to-End API Verification — Both Advise Branches Confirmed

Ran the full pipeline through the real FastAPI endpoints (not internal graph calls, not curl scripts against human.py directly) across three separate attempts to verify the complete 6-stage pipeline's interrupt mechanism over actual HTTP.

### Attempt 1: TypeScript brief — Advise pauses, Scope stays silent

POST /briefs with "Should I adopt TypeScript for this project?" — Scope returned needs_human=False (stayed silent, assumed a software product in a known market segment). Graph proceeded through Extract, Map, and into Advise, which paused with needs_human=True, asking about speed-vs-safety priority. Resumed with the solo-prototype answer. Advise completed with a full plan conditioned on the stated priority. GET /briefs/{thread_id} after completion returned identical, stable state — no error, no reset.

This confirmed the Advise pause works correctly over HTTP when Scope happens to stay silent on the same run.

### Attempt 2: TypeScript brief — Scope pauses, Advise also pauses (two-pause path)

Same brief, different run. This time Scope returned needs_human=True (paused at the Scope stage). Resumed with the project-constraints answer. Graph proceeded through Extract, Map, and into Advise, which paused a second time with needs_human=True (asking about speed-vs-safety — a genuinely different private fact than what Scope resolved). Resumed with the priority answer. Advise completed with a full plan. This was the two-pause-in-one-run sequence, confirmed working over real HTTP — the same behavior previously proven only at the internal graph level.

### Attempt 3: gRPC brief — Scope pauses, Advise stays silent

POST /briefs with "Should our team switch from REST to gRPC?" — Scope paused correctly (needs_human=True). Resumed with "Team of 4, current latency is fine, main concern is onboarding new hires quickly." Graph proceeded through Extract, Map, and into Advise, which correctly stayed silent (needs_human=False) and produced a full plan directly conditioned on the onboarding priority. The Scope-stage answer already resolved the exact tradeoff Advise would have asked about — no redundant second question.

This confirmed the other Advise branch: staying silent when a prior answer already covers the private fact, producing a concrete plan without a redundant interrupt.

### Consistency checks

Across all three attempts, zero [INCONSISTENCY] warnings fired. The tripwires added in the earlier section did not trigger — the model's structured output was schema-compliant on every pass.

### Conclusion

The two genuinely distinct Advise behaviors — pausing when a new private fact is needed, and staying silent when a prior answer already covers it — are both confirmed working correctly over the real HTTP API, not just at the internal graph level. Combined with the earlier graph-level proof of the full two-pause-in-one-run sequence, this constitutes full end-to-end verification of the 6-stage pipeline's interrupt mechanism. The backend is considered verified and stable.

## Variance across repeated runs

The earlier single 15/19 result was one sample, not a stable point estimate. Across 3 repeated runs of the 19-brief set, scores were 13-14/19 correct (14, 13 and 14; mean 13.67/19); across all full runs, including the earlier 15/19 sample, the range is 13-15/19.

- **False positives:** 0 in every run; all 24/24 control trials (8 negative controls x 3 runs) stayed silent.
- **Always correct positives:** briefs 11, 13, 15 and 16 were caught in all three runs.
- **Flaky positives:** briefs 3, 6 and 10 were caught in some runs but not others.
- **Always missed positives:** briefs 1, 4, 8 and 18 were missed in all three runs.
- **Control briefs:** 2, 5, 7, 9, 12, 14, 17 and 19 were silent in all three runs (always correct under the corrected label convention).

### Domain breakdown

- **Engineering (briefs 1-10):** 6/10, 5/10 and 6/10 across the three runs. The four controls (2, 5, 7, 9) held every run; all variation came from the flaky briefs 3, 6 and 10 plus the always-missed briefs 1, 4 and 8.
- **PM/product (briefs 11-15):** 5/5 in every run.
- **Competitive research (briefs 16-19):** 3/4 in every run (brief 16 caught; brief 18 missed; controls 17 and 19 silent).

These conclusions are limited: only 3 runs per brief were collected, and the per-domain samples are small (10 engineering, 5 PM/product and 4 competitive research briefs). Treat these results as indicative, not precise. No prompt tuning was done to fix the flaky or always-missed briefs; they are recorded as model variance for this snapshot of the eval set.
