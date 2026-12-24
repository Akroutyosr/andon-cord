import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ResearchStage } from "../../types";

interface PausedCardProps {
  question: string;
  pauseCount: number;
  stage?: ResearchStage | null;
  questionOptions?: string[] | null;
  onSubmitAnswer: (answer: string) => Promise<void>;
  isSubmitting: boolean;
}

const NOT_SURE_ANSWER =
  "I'm not sure. Use your best judgment based on the available evidence.";

function getEyebrow(stage?: ResearchStage | null, pauseCount?: number): string {
  if (stage === "advise") return "Pick a direction";
  if (stage === "research") return "Hit a genuine fork";
  if (stage === "scope" || pauseCount === 1) return "One thing before I start";
  return "Hit a genuine fork";
}

export const PausedCard: React.FC<PausedCardProps> = ({
  question,
  pauseCount,
  stage,
  questionOptions,
  onSubmitAnswer,
  isSubmitting,
}) => {
  const [answerText, setAnswerText] = useState("");

  useEffect(() => {
    setAnswerText("");
  }, [question]);
  const eyebrow = getEyebrow(stage, pauseCount);
  const options =
    Array.isArray(questionOptions) && questionOptions.length > 0
      ? questionOptions
      : [];

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = answerText.trim();
    if (!trimmed || isSubmitting) return;
    onSubmitAnswer(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleNotSure = () => {
    if (isSubmitting) return;
    onSubmitAnswer(NOT_SURE_ANSWER);
  };

  return (
    <section
      id="paused-screen-container"
      className="max-w-[640px] mx-auto w-full animate-rise"
    >
      <div className="glass rounded-3xl overflow-hidden shadow-xl shadow-indigo-200/40">
        <div
          aria-hidden="true"
          className="h-1.5 w-full"
          style={{
            background:
              "linear-gradient(90deg, #CBD83B 0%, #A88AED 55%, #7CB8C0 100%)",
          }}
        />
        <div className="p-7 sm:p-9 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full animate-lamp shrink-0"
              style={{ background: "#CBD83B" }}
              aria-hidden="true"
            />
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "#4B63B6" }}
            >
              {eyebrow}
            </span>
          </span>
          {pauseCount > 0 && (
            <span
              id="questions-asked-badge"
              className="text-xs text-[#1E1F2B]/50 tabular-nums"
            >
              {pauseCount} {pauseCount === 1 ? "question" : "questions"} asked
              this run
            </span>
          )}
        </div>

        <h1
          id="primary-question-text"
          className="font-display text-2xl sm:text-[28px] font-semibold leading-snug text-[#1E1F2B]"
          style={{ textWrap: "balance" }}
        >
          {question}
        </h1>

        <p className="text-[15px] leading-relaxed text-[#1E1F2B]/60 -mt-2">
          I paused here so the rest of the map reflects your call. Give a quick
          steer and I will pick right back up.
        </p>

        {options.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={isSubmitting}
                onClick={() => onSubmitAnswer(opt)}
                className="fun-lift glass rounded-full px-4 py-2 text-xs sm:text-[13px] font-medium text-[#1E1F2B] hover:brightness-105 cursor-pointer disabled:opacity-50 shadow-sm shadow-indigo-100/50"
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        <form
          id="clarification-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="guidance-textarea"
              className="text-xs font-semibold uppercase tracking-wider text-[#1E1F2B]/50"
            >
              Your Direction &amp; Guidance
            </label>
            <div className="glass focus-glow rounded-2xl">
              <textarea
                id="guidance-textarea"
                rows={4}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Share a preference, constraint, or scope boundary… (Enter to send)"
                disabled={isSubmitting}
                maxLength={1500}
                required
                className="w-full bg-transparent px-4 py-3.5 text-[15px] text-[#1E1F2B] placeholder:text-[#1E1F2B]/40 focus:outline-none resize-none rounded-2xl leading-relaxed disabled:opacity-50"
              />
            </div>
            {answerText.length >= 1200 && (
              <p className="px-1 text-xs text-[#1E1F2B]/50 tabular-nums text-right">
                {answerText.length.toLocaleString()} / 1,500
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleNotSure}
              disabled={isSubmitting}
              className="fun-lift glass inline-flex items-center justify-center px-4 py-2.5 rounded-full text-xs sm:text-[13px] font-medium text-[#1E1F2B]/75 hover:text-[#1E1F2B] hover:brightness-105 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Not sure, use your best judgment
            </button>

            <button
              id="resume-research-button"
              type="submit"
              disabled={!answerText.trim() || isSubmitting}
              className="fun-lift inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold text-white hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              style={{
                background: "#7C5CD6",
                boxShadow: "0 6px 18px rgba(124,92,214,0.34)",
              }}
            >
              <span>
                {isSubmitting ? "Resuming..." : "Resume research"}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
        </div>
      </div>
    </section>
  );
};
