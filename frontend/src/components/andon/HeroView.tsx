import React, { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Search,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from "lucide-react";
import { PullableCord } from "./PullableCord";

interface HeroViewProps {
  onSubmitBrief: (brief: string) => Promise<void>;
  isSubmitting: boolean;
}

const EXAMPLE_BRIEFS = [
  {
    text: "What are the tradeoffs between REST and gRPC?",
    icon: Compass,
  },
  {
    text: "Should our team switch from REST to gRPC?",
    icon: Zap,
  },
  {
    text: "Is liquid cooling viable for micro-datacenters?",
    icon: Sparkles,
  },
];

const PIPELINE_STEPS = ["Scope", "Research", "Advise"];

const SITUATION_CHIPS = [
  "Solo builder",
  "Small team",
  "Engineering lead",
  "Product / Ops",
];

const PRIORITY_CHIPS = [
  "Speed to ship",
  "Low cost",
  "Easy onboarding",
  "Reliability",
];

const MAX_BRIEF_LEN = 1500;

function composeBrief(
  question: string,
  situation: string,
  priority: string,
  constraints: string
): string {
  const base = question.trim();
  const lines: string[] = [];
  if (situation.trim()) lines.push(`- Situation: ${situation.trim()}`);
  if (priority.trim()) lines.push(`- Priority: ${priority.trim()}`);
  if (constraints.trim()) lines.push(`- Constraints: ${constraints.trim()}`);
  if (lines.length === 0) return base;
  return `${base}\n\nContext:\n${lines.join("\n")}`;
}

export const HeroView: React.FC<HeroViewProps> = ({
  onSubmitBrief,
  isSubmitting,
}) => {
  const [briefText, setBriefText] = useState("");
  const [contextOpen, setContextOpen] = useState(false);
  const [situation, setSituation] = useState("");
  const [priority, setPriority] = useState("");
  const [constraints, setConstraints] = useState("");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderVisible, setPlaceholderVisible] = useState(true);

  React.useEffect(() => {
    if (briefText.length > 0) return;

    let fadeTimeout: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setPlaceholderVisible(false);
      fadeTimeout = setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % EXAMPLE_BRIEFS.length);
        setPlaceholderVisible(true);
      }, 320);
    }, 4500);

    return () => {
      clearInterval(interval);
      if (fadeTimeout) clearTimeout(fadeTimeout);
    };
  }, [briefText.length]);

  const combinedBrief = composeBrief(briefText, situation, priority, constraints);
  const hasContext = Boolean(
    situation.trim() || priority.trim() || constraints.trim()
  );
  const isTooLong = combinedBrief.length > MAX_BRIEF_LEN;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!briefText.trim() || isSubmitting || isTooLong) return;
    onSubmitBrief(combinedBrief);
  };

  const toggleChip = (
    current: string,
    setter: (next: string) => void,
    value: string
  ) => {
    setter(current === value ? "" : value);
  };

  return (
    <section
      id="start-screen-container"
      className="relative max-w-[1180px] mx-auto w-full grid lg:grid-cols-[1.25fr_1fr] gap-12 lg:gap-8 items-center animate-rise"
    >
      {/* Mobile soft gradient backdrop behind left column */}
      <div
        aria-hidden="true"
        className="lg:hidden absolute -inset-x-6 -top-10 -bottom-6 -z-10 pointer-events-none blur-3xl opacity-40"
        style={{
          background:
            "radial-gradient(circle at 25% 30%, rgba(168,138,237,0.6), transparent 58%), radial-gradient(circle at 80% 55%, rgba(124,184,192,0.55), transparent 56%), radial-gradient(circle at 55% 85%, rgba(203,216,59,0.45), transparent 55%)",
        }}
      />

      {/* Left column: headline, subheading, search bar, optional guided context */}
      <div className="flex flex-col items-start text-left max-w-[640px] w-full">
        <h1
          className="font-display font-bold text-[#1E1F2B] leading-[1.1] mb-5"
          style={{
            fontSize: "clamp(2.25rem, 5.2vw, 3.4rem)",
            textWrap: "balance",
          }}
        >
          Research that{" "}
          <span className="pear-highlight">earns the interruption.</span>
        </h1>

        <p className="text-[15px] sm:text-base leading-relaxed text-[#1E1F2B]/65 mb-8 max-w-[520px]">
          Drop a question and go grab coffee. It gathers sources, maps what
          holds up, and only{" "}
          <span className="font-semibold" style={{ color: "#7C5CD6" }}>
            pulls the cord
          </span>{" "}
          when a decision needs <em>your</em> call.
        </p>

        <form id="brief-form" onSubmit={handleSubmit} className="w-full">
          <div className="glass focus-glow rounded-full flex items-center gap-3 pl-5 sm:pl-6 pr-2 h-16 shadow-lg shadow-indigo-200/40 w-full">
            <Search
              className="w-5 h-5 shrink-0"
              style={{ color: "#4B63B6" }}
              aria-hidden="true"
            />

            <div className="relative flex-1 min-w-0 flex items-center h-full">
              <label htmlFor="brief-input" className="sr-only">
                Research brief
              </label>
              {briefText.length === 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-y-0 left-0 right-0 flex items-center text-[15px] text-[#1E1F2B]/40 truncate transition-opacity duration-300"
                  style={{ opacity: placeholderVisible ? 1 : 0 }}
                >
                  {EXAMPLE_BRIEFS[placeholderIndex].text}
                </span>
              )}
              <input
                id="brief-input"
                type="text"
                value={briefText}
                onChange={(e) => setBriefText(e.target.value)}
                disabled={isSubmitting}
                maxLength={MAX_BRIEF_LEN}
                autoComplete="off"
                className="w-full h-full bg-transparent text-[15px] text-[#1E1F2B] focus:outline-none disabled:opacity-50"
              />
            </div>

            <button
              id="hand-off-button"
              type="submit"
              disabled={!briefText.trim() || isSubmitting || isTooLong}
              aria-label="Hand off to team"
              title="Hand off to team"
              className="fun-lift w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0 hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              style={{
                background: "#7C5CD6",
                boxShadow: "0 6px 18px rgba(124,92,214,0.34)",
              }}
            >
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Optional guided context toggle */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <button
              type="button"
              aria-expanded={contextOpen}
              onClick={() => setContextOpen((open) => !open)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1F2B]/70 hover:text-[#1E1F2B] transition cursor-pointer rounded-full px-2.5 py-1 hover:bg-[#1E1F2B]/[0.04]"
            >
              <SlidersHorizontal
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: "#4B63B6" }}
                aria-hidden="true"
              />
              <span>
                {hasContext ? "Context added" : "Add context (optional)"}
              </span>
              {hasContext && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: "#CBD83B" }}
                  aria-hidden="true"
                />
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#1E1F2B]/45 transition-transform ${
                  contextOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {combinedBrief.length >= 1200 && (
              <p
                className={`text-xs tabular-nums ${
                  isTooLong ? "font-semibold text-[#1E1F2B]" : "text-[#1E1F2B]/50"
                }`}
              >
                {combinedBrief.length.toLocaleString()} / 1,500
              </p>
            )}
          </div>

          {contextOpen && (
            <div className="glass rounded-3xl p-5 mt-2 shadow-lg shadow-indigo-200/30 flex flex-col gap-4 animate-rise">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs leading-relaxed text-[#1E1F2B]/60">
                  Share only what&apos;s private to you. Skip anything a web
                  search can find.
                </p>
                {hasContext && (
                  <button
                    type="button"
                    onClick={() => {
                      setSituation("");
                      setPriority("");
                      setConstraints("");
                    }}
                    className="text-xs font-medium text-[#1E1F2B]/50 hover:text-[#1E1F2B] shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/50">
                  Situation
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SITUATION_CHIPS.map((chip) => {
                    const active = situation === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleChip(situation, setSituation, chip)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                          active
                            ? "text-white shadow-sm"
                            : "bg-white/55 text-[#1E1F2B]/75 hover:bg-white/80"
                        }`}
                        style={active ? { background: "#7C5CD6" } : undefined}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/50">
                  What matters most
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRIORITY_CHIPS.map((chip) => {
                    const active = priority === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleChip(priority, setPriority, chip)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                          active
                            ? "text-white shadow-sm"
                            : "bg-white/55 text-[#1E1F2B]/75 hover:bg-white/80"
                        }`}
                        style={active ? { background: "#7C5CD6" } : undefined}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="brief-constraints-input"
                  className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/50"
                >
                  Constraints or deadline
                </label>
                <div className="bg-white/55 focus-glow rounded-2xl border border-white/80">
                  <input
                    id="brief-constraints-input"
                    type="text"
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={400}
                    placeholder="e.g., 2-week deadline, existing Postgres stack, small budget"
                    className="w-full bg-transparent px-3.5 py-2.5 text-[13px] text-[#1E1F2B] placeholder:text-[#1E1F2B]/40 focus:outline-none rounded-2xl disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          )}
        </form>

        <div className="mt-5 flex flex-col gap-2 w-full">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
            Try an example
          </span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_BRIEFS.map(({ text, icon: Icon }) => (
              <button
                key={text}
                type="button"
                disabled={isSubmitting}
                onClick={() => onSubmitBrief(text)}
                className="fun-lift glass rounded-full px-3.5 py-2 text-xs font-medium text-[#1E1F2B]/80 hover:text-[#1E1F2B] hover:brightness-105 cursor-pointer disabled:opacity-50 text-left inline-flex items-center gap-1.5 shadow-sm shadow-indigo-100/50"
              >
                <Icon
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: "#7C5CD6" }}
                  aria-hidden="true"
                />
                <span>{text}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 flex-wrap text-xs text-[#1E1F2B]/45">
          {PIPELINE_STEPS.map((step, index) => (
            <React.Fragment key={step}>
              <span className="px-3 py-1 rounded-full bg-[#1E1F2B]/[0.04]">
                {step}
              </span>
              {index < PIPELINE_STEPS.length - 1 && (
                <span aria-hidden="true" className="text-[#1E1F2B]/30">
                  →
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Right column: interactive pullable Andon Cord toy */}
      <div className="flex items-center justify-center">
        <PullableCord />
      </div>
    </section>
  );
};
