import React, { useEffect, useState } from "react";
import { Check, Square } from "lucide-react";
import { ResearchStage } from "../../types";

interface WorkingViewProps {
  briefText: string | null;
  stage: ResearchStage;
  startedAt: number;
  interpretation?: string | null;
  subQuestions?: string[] | null;
  onStop: () => void;
}

const STAGES: Array<{
  key: ResearchStage;
  label: string;
  activeBg: string;
  activeText: string;
  copy: string;
  description: string;
}> = [
  {
    key: "scope",
    label: "Scope",
    activeBg: "#7C5CD6",
    activeText: "#FFFFFF",
    copy: "Clarifying the scope…",
    description:
      "Checking whether anything in the question needs a quick steer before gathering evidence.",
  },
  {
    key: "research",
    label: "Research",
    activeBg: "#7CB8C0",
    activeText: "#1E1F2B",
    copy: "Reasoning through sources…",
    description:
      "Searching the live web in parallel and sorting claims into agreed, contested, and thin evidence.",
  },
  {
    key: "advise",
    label: "Advise",
    activeBg: "#CBD83B",
    activeText: "#1E1F2B",
    copy: "Shaping your plan…",
    description:
      "Turning the evidence map into clear options and next steps.",
  },
];

const STAGE_QUIPS: Record<ResearchStage, string[]> = {
  scope: [
    "Reading your question carefully…",
    "Checking if anything's hiding in plain sight…",
    "Splitting this into crisp searches…",
  ],
  research: [
    "Sending runners to the web…",
    "Collecting receipts and real quotes…",
    "Checking who actually agrees…",
    "Running the skeptic review pass…",
  ],
  advise: [
    "Putting the puzzle pieces together…",
    "Weighing tradeoffs without the fluff…",
    "Brewing your game plan…",
  ],
};

function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export const WorkingView: React.FC<WorkingViewProps> = ({
  briefText,
  stage,
  startedAt,
  interpretation,
  subQuestions,
  onStop,
}) => {
  const [elapsedMs, setElapsedMs] = useState(() => Date.now() - startedAt);
  const [quipIndex, setQuipIndex] = useState(0);

  useEffect(() => {
    setElapsedMs(Date.now() - startedAt);
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  useEffect(() => {
    setQuipIndex(0);
    const list = STAGE_QUIPS[stage] ?? [];
    if (list.length <= 1) return;
    const id = setInterval(() => {
      setQuipIndex((prev) => (prev + 1) % list.length);
    }, 3800);
    return () => clearInterval(id);
  }, [stage]);

  const activeIndex = STAGES.findIndex((s) => s.key === stage);
  const activeStage = STAGES[activeIndex] ?? STAGES[0];

  const truncatedBrief =
    briefText && briefText.length > 140
      ? `${briefText.slice(0, 140).trimEnd()}…`
      : briefText;

  return (
    <section
      id="working-screen-container"
      className="max-w-[680px] mx-auto w-full flex flex-col items-center text-center gap-7 animate-rise"
    >
      {/* Status pill with stage-specific copy */}
      <div
        role="status"
        aria-live="polite"
        className="glass rounded-full px-5 py-2.5 inline-flex items-center gap-3 shadow-lg shadow-indigo-200/40"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span
            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-70"
            style={{ background: activeStage.activeBg }}
          />
          <span
            className="relative inline-flex rounded-full h-2.5 w-2.5"
            style={{ background: activeStage.activeBg }}
          />
        </span>
        <span
          key={`${stage}-${quipIndex}`}
          className="font-display font-medium text-[15px] text-[#1E1F2B] animate-rise"
        >
          {STAGE_QUIPS[stage]?.[quipIndex] ?? activeStage.copy}
        </span>
      </div>

      {/* Animated Andon Line track */}
      <div
        className="w-full max-w-[460px] glass rounded-3xl px-6 py-5 shadow-lg shadow-indigo-200/35"
        aria-label="Research stages"
      >
        <div className="relative flex items-center justify-between">
          {/* Base rail */}
          <div
            aria-hidden="true"
            className="absolute left-5 right-5 top-4 h-[3px] rounded-full bg-[#1E1F2B]/[0.08] overflow-hidden"
          >
            {/* Completed progress fill */}
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width:
                  activeIndex <= 0
                    ? "18%"
                    : activeIndex === 1
                    ? "60%"
                    : "100%",
                background:
                  activeIndex === 0
                    ? "#7C5CD6"
                    : activeIndex === 1
                    ? "linear-gradient(90deg, #7C5CD6, #7CB8C0)"
                    : "linear-gradient(90deg, #7C5CD6, #7CB8C0, #CBD83B)",
              }}
            />
            {/* Soft gliding light dot */}
            <div
              className="absolute inset-y-0 w-16 rounded-full animate-glide"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent)",
              }}
            />
          </div>

          {STAGES.map((item, idx) => {
            const isCompleted = idx < activeIndex;
            const isActive = idx === activeIndex;

            return (
              <div
                key={item.key}
                className="relative z-10 flex flex-col items-center gap-2"
                aria-current={isActive ? "step" : undefined}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isActive
                      ? "shadow-md scale-110"
                      : isCompleted
                      ? "bg-white border border-white shadow-sm"
                      : "bg-white/70 border border-white/80"
                  }`}
                  style={
                    isActive ? { background: item.activeBg } : undefined
                  }
                >
                  {isCompleted ? (
                    <Check
                      className="w-4 h-4"
                      style={{ color: "#4B63B6" }}
                      aria-hidden="true"
                    />
                  ) : isActive ? (
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: item.activeText }}
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="w-2 h-2 rounded-full bg-[#1E1F2B]/20"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <span
                  className={`text-xs font-medium transition ${
                    isActive
                      ? "text-[#1E1F2B] font-semibold"
                      : isCompleted
                      ? "text-[#1E1F2B]/75"
                      : "text-[#1E1F2B]/40"
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage description + live polled sub-questions */}
      <div className="flex flex-col items-center gap-4 w-full">
        <p className="text-[15px] leading-relaxed text-[#1E1F2B]/60 max-w-[480px]">
          {activeStage.description}
        </p>

        {interpretation && (
          <p className="text-xs leading-relaxed text-[#1E1F2B]/55 max-w-[520px] animate-rise">
            <span className="font-semibold text-[#1E1F2B]/70">Assuming:</span>{" "}
            {interpretation}
          </p>
        )}

        {subQuestions && subQuestions.length > 0 && (
          <div className="w-full max-w-[560px] glass rounded-2xl p-4 text-left flex flex-col gap-2.5 animate-rise shadow-sm shadow-indigo-100/50">
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "#4B63B6" }}
            >
              {stage === "research"
                ? "Searching in parallel"
                : "Sub-questions gathered"}
            </span>
            <ul className="flex flex-col gap-2">
              {subQuestions.map((sq, idx) => (
                <li
                  key={`${idx}-${sq}`}
                  className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#1E1F2B]/80 animate-rise"
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${
                      stage === "research" ? "animate-pulse" : ""
                    }`}
                    style={{
                      background: stage === "research" ? "#7CB8C0" : "#4B63B6",
                    }}
                    aria-hidden="true"
                  />
                  <span>{sq}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {truncatedBrief && !subQuestions?.length && (
          <p className="text-sm italic leading-relaxed text-[#1E1F2B]/50 max-w-[520px]">
            “{truncatedBrief}”
          </p>
        )}
      </div>

      {/* Elapsed time + Stop control */}
      <div className="flex items-center gap-3 pt-1">
        <span className="text-xs text-[#1E1F2B]/50 tabular-nums">
          {formatElapsed(elapsedMs)} elapsed
        </span>

        <button
          type="button"
          onClick={onStop}
          className="glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#1E1F2B]/75 hover:text-[#1E1F2B] hover:brightness-105 transition cursor-pointer"
        >
          <Square className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>Stop</span>
        </button>
      </div>
    </section>
  );
};
