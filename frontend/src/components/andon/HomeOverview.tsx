import React, { useState } from "react";
import {
  ArrowRight,
  Compass,
  Layers,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

interface HomeOverviewProps {
  onSelectBrief: (brief: string) => void;
  isSubmitting: boolean;
}

type ProofMode = "answered" | "silent";

const HOW_IT_WORKS = [
  {
    eyebrow: "Public facts",
    dot: "#7CB8C0",
    title: "Searches quietly on its own",
    body: "Splits your brief into focused web queries and pulls cited claims with direct source links and quotes. Never asks you what search can answer.",
  },
  {
    eyebrow: "Private facts",
    dot: "#CBD83B",
    title: "Pauses once when it truly matters",
    body: "If the right answer depends on your budget, team, timeline, or priority, it pulls the cord and asks one clear question, then resumes right where it stopped.",
  },
  {
    eyebrow: "Evidence map + plan",
    dot: "#7C5CD6",
    title: "Separates consensus from noise",
    body: "Sorts findings into Agreed, Contested, and Thin evidence, runs a critic review pass, and turns the map into trade-offs and concrete next steps.",
  },
];

const LEVELS = [
  {
    icon: User,
    level: "Individual builders & learners",
    summary:
      "Make tool, stack, or study decisions quickly without opening ten conflicting blog posts or steering a long chat thread.",
    example: "Good for: side-project choices, technical tradeoffs, deep dives.",
  },
  {
    icon: Users,
    level: "Teams & technical leads",
    summary:
      "Frame migrations and build-vs-buy calls around real constraints, then share a single cited permalink with your team.",
    example: "Good for: RFC prep, onboarding priorities, scoping risks.",
  },
  {
    icon: Compass,
    level: "Product & strategy decisions",
    summary:
      "See where sources agree versus where evidence is thin before committing roadmap time, positioning, or budget.",
    example: "Good for: competitive scans, launch tradeoffs, prioritization.",
  },
];

const DOMAINS = [
  {
    domain: "Engineering",
    mode: "Likely pauses for team context",
    dot: "#CBD83B",
    brief:
      "Should we use Server-Sent Events or WebSockets for live updates in our app?",
  },
  {
    domain: "Engineering · Public",
    mode: "Works silently end-to-end",
    dot: "#7CB8C0",
    brief: "Compare cold start latency between AWS Lambda and Google Cloud Run.",
  },
  {
    domain: "Project management",
    mode: "Likely pauses for priorities",
    dot: "#CBD83B",
    brief: "Should I cut scope or push back our Q3 launch date?",
  },
  {
    domain: "Project management · Public",
    mode: "Works silently end-to-end",
    dot: "#7CB8C0",
    brief: "How do Kanban and Scrum differ in sprint planning overhead?",
  },
  {
    domain: "Competitive research",
    mode: "Likely pauses for product scope",
    dot: "#CBD83B",
    brief: "Do a competitive comparison for our product.",
  },
  {
    domain: "Market research · Public",
    mode: "Maps mixed evidence",
    dot: "#7C5CD6",
    brief: "What features do leading vector database vendors charge extra for?",
  },
];

export const HomeOverview: React.FC<HomeOverviewProps> = ({
  onSelectBrief,
  isSubmitting,
}) => {
  const [proofMode, setProofMode] = useState<ProofMode>("answered");

  return (
    <div className="w-full max-w-[1180px] mx-auto mt-16 sm:mt-24 flex flex-col gap-16 sm:gap-20 pb-8">
      {/* 1. Interactive "Pull vs. Silence" proof explorer */}
      <section
        aria-label="Why pausing works"
        className="glass-ivory rounded-3xl p-6 sm:p-8 flex flex-col gap-6"
        style={{
          boxShadow:
            "0 0 0 1px rgba(203,216,59,0.3), 0 20px 50px rgba(168,138,237,0.16)",
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="flex flex-col gap-2 max-w-[600px]">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 shrink-0"
                style={{ color: "#4B63B6" }}
                aria-hidden="true"
              />
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "#4B63B6" }}
              >
                Interactive experiment · Baseline walkthrough
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1E1F2B] leading-snug">
              &ldquo;Should our team switch from REST to gRPC?&rdquo;
            </h2>
            <p className="text-[14px] leading-relaxed text-[#1E1F2B]/60">
              Same brief run twice. Toggle below to see why skipping the
              pause doesn&apos;t just lower quality.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Compare answered vs forced silent run"
            className="inline-flex items-center gap-1 bg-white/65 rounded-full p-1 border border-white/85 shrink-0 self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={proofMode === "answered"}
              onClick={() => setProofMode("answered")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                proofMode === "answered"
                  ? "text-white shadow-sm"
                  : "text-[#1E1F2B]/65 hover:text-[#1E1F2B]"
              }`}
              style={
                proofMode === "answered" ? { background: "#7C5CD6" } : undefined
              }
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  background:
                    proofMode === "answered"
                      ? "#CBD83B"
                      : "rgba(203,216,59,0.65)",
                }}
                aria-hidden="true"
              />
              <span>With the cord</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={proofMode === "silent"}
              onClick={() => setProofMode("silent")}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                proofMode === "silent"
                  ? "bg-[#1E1F2B] text-white shadow-sm"
                  : "text-[#1E1F2B]/65 hover:text-[#1E1F2B]"
              }`}
            >
              Forced silent
            </button>
          </div>
        </div>

        {/* Dynamic comparison stage */}
        {proofMode === "answered" ? (
          <div
            key="answered"
            role="tabpanel"
            className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5 items-stretch animate-rise"
          >
            <div className="rounded-2xl bg-white/65 border border-white/90 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full animate-lamp shrink-0"
                    style={{ background: "#CBD83B" }}
                    aria-hidden="true"
                  />
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: "#4B63B6" }}
                  >
                    Paused once at Scope
                  </span>
                </div>
                <p className="text-[14px] font-medium text-[#1E1F2B] leading-snug">
                  &ldquo;What matters most for this switch: latency, team
                  onboarding, or payload efficiency?&rdquo;
                </p>
                <div className="rounded-xl bg-[#7C5CD6]/[0.08] px-3.5 py-2.5 mt-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45 block mb-0.5">
                    Your steer
                  </span>
                  <p className="text-[13px] font-medium text-[#1E1F2B]">
                    &ldquo;Main concern is onboarding new hires quickly.&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2 border-t border-[#1E1F2B]/[0.08]">
                <div>
                  <span className="font-display text-xl font-bold text-[#1E1F2B] tabular-nums block">
                    15/19
                  </span>
                  <span className="text-[11px] text-[#1E1F2B]/55">
                    Baseline accuracy
                  </span>
                </div>
                <div>
                  <span className="font-display text-xl font-bold text-[#1E1F2B] tabular-nums block">
                    0
                  </span>
                  <span className="text-[11px] text-[#1E1F2B]/55">
                    False interrupts
                  </span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#1E1F2B]/50">
                  <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>3 domains</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/65 border border-white/90 p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#1E1F2B]/55">
                  <span className="font-medium text-[#1E1F2B]">
                    Outcome: focused map &amp; concrete plan
                  </span>
                  <span>Onboarding lens</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden flex bg-[#1E1F2B]/[0.06]">
                  <div className="h-full" style={{ width: "55%", background: "#CBD83B" }} />
                  <div className="h-full" style={{ width: "30%", background: "#7C5CD6" }} />
                  <div className="h-full" style={{ width: "15%", background: "#7CB8C0" }} />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5 text-xs leading-relaxed">
                <div className="rounded-xl bg-white/75 p-3 border border-white">
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold mb-1.5"
                    style={{ background: "#CBD83B", color: "#1E1F2B" }}
                  >
                    Agreed
                  </span>
                  <p className="text-[#1E1F2B]/75">
                    gRPC adds Protobuf &amp; tooling concepts new hires must
                    learn upfront.
                  </p>
                </div>
                <div className="rounded-xl bg-white/75 p-3 border border-white">
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold mb-1.5 text-white"
                    style={{ background: "#7C5CD6" }}
                  >
                    Contested
                  </span>
                  <p className="text-[#1E1F2B]/75">
                    Whether strict contracts speed up onboarding after the first
                    month.
                  </p>
                </div>
                <div className="rounded-xl bg-white/75 p-3 border border-white">
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold mb-1.5"
                    style={{ background: "#7CB8C0", color: "#1E1F2B" }}
                  >
                    Plan
                  </span>
                  <p className="text-[#1E1F2B]/75">
                    Keep REST at public edges; pilot gRPC on one internal
                    service with templates.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            key="silent"
            role="tabpanel"
            className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5 items-stretch animate-rise"
          >
            <div className="rounded-2xl bg-white/50 border border-white/80 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
                  Cord disabled
                </span>
                <p className="text-[14px] font-medium text-[#1E1F2B] leading-snug">
                  Scope guessed blindly and formed sub-questions tied to missing
                  private facts:
                </p>
                <ul className="flex flex-col gap-1.5 text-xs text-[#1E1F2B]/55 pt-1">
                  <li>• &ldquo;Does team size justify gRPC migration?&rdquo;</li>
                  <li>• &ldquo;Is latency requirement critical here?&rdquo;</li>
                </ul>
              </div>
              <p className="text-xs text-[#1E1F2B]/50 pt-2 border-t border-[#1E1F2B]/[0.08]">
                Those answers don&apos;t exist on the public web.
              </p>
            </div>

            <div className="rounded-2xl bg-white/40 border border-dashed border-[#1E1F2B]/20 p-5 flex flex-col justify-center gap-3">
              <div className="flex items-center justify-between text-xs text-[#1E1F2B]/50">
                <span className="font-semibold text-[#1E1F2B]">
                  Outcome: 0 grounded claims extracted
                </span>
                <span className="tabular-nums">Empty map</span>
              </div>
              <div className="h-2 rounded-full bg-[#1E1F2B]/[0.08]" />
              <p className="text-[13px] leading-relaxed text-[#1E1F2B]/60">
                Without knowing your constraint, search returned nothing usable
                and the map had no evidence to organize.{" "}
                <span className="font-medium text-[#1E1F2B]">
                  Not a worse report. No usable report at all.
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. One rule, three outcomes */}
      <section
        aria-labelledby="how-it-works-heading"
        className="flex flex-col gap-6"
      >
        <div className="flex flex-col gap-2 max-w-[600px]">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "#4B63B6" }}
          >
            How Andon Cord thinks
          </span>
          <h2
            id="how-it-works-heading"
            className="font-display text-xl sm:text-2xl font-semibold text-[#1E1F2B]"
          >
            One simple rule decides when to keep working and when to ask.
          </h2>
          <p className="text-[15px] leading-relaxed text-[#1E1F2B]/60">
            Most research tools either pepper you with permission prompts or
            quietly guess at your constraints. Andon Cord draws a clean line
            between public facts and facts that live only in your head.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {HOW_IT_WORKS.map((item) => (
            <article
              key={item.eyebrow}
              className="glass rounded-2xl p-5 sm:p-6 shadow-sm shadow-indigo-100/50 flex flex-col gap-2.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: item.dot }}
                  aria-hidden="true"
                />
                <span
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "#4B63B6" }}
                >
                  {item.eyebrow}
                </span>
              </div>
              <h3 className="font-display text-[17px] font-semibold text-[#1E1F2B]">
                {item.title}
              </h3>
              <p className="text-[14px] leading-relaxed text-[#1E1F2B]/60">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Useful on different levels */}
      <section aria-labelledby="levels-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 max-w-[560px]">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "#4B63B6" }}
          >
            Built for different levels
          </span>
          <h2
            id="levels-heading"
            className="font-display text-xl sm:text-2xl font-semibold text-[#1E1F2B]"
          >
            From quick solo checks to shared team decisions.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {LEVELS.map(({ icon: Icon, level, summary, example }) => (
            <article
              key={level}
              className="glass rounded-2xl p-5 sm:p-6 shadow-sm shadow-indigo-100/50 flex flex-col gap-3"
            >
              <div className="w-9 h-9 rounded-full bg-white/70 flex items-center justify-center shrink-0">
                <Icon
                  className="w-4 h-4"
                  style={{ color: "#4B63B6" }}
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-[17px] font-semibold text-[#1E1F2B]">
                {level}
              </h3>
              <p className="text-[14px] leading-relaxed text-[#1E1F2B]/60">
                {summary}
              </p>
              <p className="text-xs text-[#1E1F2B]/45 pt-1 mt-auto">
                {example}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Try across domains */}
      <section aria-labelledby="domains-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 max-w-[580px]">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "#4B63B6" }}
          >
            Across domains
          </span>
          <h2
            id="domains-heading"
            className="font-display text-xl sm:text-2xl font-semibold text-[#1E1F2B]"
          >
            Same rule across engineering, planning, and market research.
          </h2>
          <p className="text-[15px] leading-relaxed text-[#1E1F2B]/60">
            Click any brief below to see how Andon Cord adapts: working quietly
            on open questions and pausing once when your context changes the
            plan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOMAINS.map((item) => (
            <button
              key={item.brief}
              type="button"
              disabled={isSubmitting}
              onClick={() => onSelectBrief(item.brief)}
              className="group glass rounded-2xl p-5 text-left flex flex-col justify-between gap-4 shadow-sm shadow-indigo-100/50 transition hover:brightness-[1.03] hover:shadow-lg hover:shadow-indigo-200/40 cursor-pointer disabled:opacity-50"
            >
              <div className="flex flex-col gap-2">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: "#4B63B6" }}
                >
                  {item.domain}
                </span>
                <p className="text-[14px] leading-relaxed text-[#1E1F2B] font-medium">
                  {item.brief}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 w-full pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#1E1F2B]/55">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: item.dot }}
                    aria-hidden="true"
                  />
                  <span>{item.mode}</span>
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#1E1F2B]/35 group-hover:text-[#1E1F2B]/70 group-hover:translate-x-0.5 transition shrink-0"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
