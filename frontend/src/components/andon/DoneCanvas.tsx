import React, { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  AdviceOption,
  ClaimItem,
  ClarificationItem,
  ConsensusMap,
} from "../../types";

interface DoneCanvasProps {
  threadId: string | null;
  briefText: string | null;
  mapOutput: string | null;
  consensusMap: ConsensusMap;
  pauseCount: number;
  adviceExplanation?: string | null;
  adviceOptions?: AdviceOption[] | null;
  advicePlan?: string | null;
  adviseAnswer?: string | null;
  interpretation?: string | null;
  subQuestions?: string[] | null;
  clarifications?: ClarificationItem[] | null;
  criticIssues?: string | null;
  criticRevised?: boolean;
  criticSkipped?: boolean;
  fromCache?: boolean;
  onStartNewBrief: () => void;
}

type ColumnKey = "agreed" | "contested" | "thinEvidence";

const COLUMNS: Array<{
  key: ColumnKey;
  title: string;
  badgeBg: string;
  badgeText: string;
  emptyText: string;
}> = [
  {
    key: "agreed",
    title: "Agreed",
    badgeBg: "#CBD83B",
    badgeText: "#1E1F2B",
    emptyText: "No agreed claims in this map.",
  },
  {
    key: "contested",
    title: "Contested",
    badgeBg: "#7C5CD6",
    badgeText: "#FFFFFF",
    emptyText: "No contested claims in this map.",
  },
  {
    key: "thinEvidence",
    title: "Thin evidence",
    badgeBg: "#7CB8C0",
    badgeText: "#1E1F2B",
    emptyText: "No thin-evidence claims in this map.",
  },
];

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1E1F2B]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderPlanMarkdown(markdown: string): React.ReactNode {
  const lines = markdown
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#1E1F2B]/80">
      {lines.map((line, idx) => {
        if (/^#{1,3}\s+/.test(line)) {
          return (
            <h4
              key={idx}
              className="font-display font-semibold text-base text-[#1E1F2B] pt-1"
            >
              {line.replace(/^#{1,3}\s+/, "")}
            </h4>
          );
        }
        if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
          const itemText = line.replace(/^[-*]\s+|\d+\.\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-2.5">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0 mt-2.5"
                style={{ background: "#A88AED" }}
                aria-hidden="true"
              />
              <span>{renderBoldText(itemText)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderBoldText(line)}</p>;
      })}
    </div>
  );
}

const ClaimCard: React.FC<{
  claim: ClaimItem;
  delayMs: number;
  pinned: boolean;
  onTogglePin: (id: string) => void;
}> = ({ claim, delayMs, pinned, onTogglePin }) => (
  <article
    className="group fun-lift glass rounded-2xl p-4 shadow-sm shadow-indigo-100/50 flex flex-col gap-3 animate-rise hover:shadow-lg hover:shadow-indigo-200/45"
    style={{
      animationDelay: `${delayMs}ms`,
      boxShadow: pinned ? "0 0 0 1.5px rgba(124,92,214,0.55)" : undefined,
    }}
  >
    <div className="flex items-start justify-between gap-2.5">
      <p className="text-[14px] leading-relaxed text-[#1E1F2B]">{claim.text}</p>
      <button
        type="button"
        onClick={() => onTogglePin(claim.id)}
        aria-pressed={pinned}
        aria-label={pinned ? "Unpin claim" : "Pin claim to shortlist"}
        title={pinned ? "Unpin claim" : "Pin to shortlist"}
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
          pinned
            ? "text-[#7C5CD6] bg-[#7C5CD6]/10"
            : "text-[#1E1F2B]/30 hover:text-[#1E1F2B]/70 hover:bg-[#1E1F2B]/[0.05]"
        }`}
      >
        <Bookmark
          className={`w-3.5 h-3.5 ${pinned ? "fill-current" : ""}`}
          aria-hidden="true"
        />
      </button>
    </div>
    {claim.sourceUrl ? (
      <a
        href={claim.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline underline-offset-2 min-w-0 max-w-full"
        style={{ color: "#4B63B6" }}
      >
        <span className="truncate">
          {claim.sourceTitle || claim.sourceDomain || claim.sourceUrl}
        </span>
        {claim.sourceDomain &&
          claim.sourceTitle &&
          !claim.sourceTitle.toLowerCase().includes(claim.sourceDomain.toLowerCase()) && (
            <span className="text-[#1E1F2B]/45 font-normal shrink-0">
              · {claim.sourceDomain}
            </span>
          )}
        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </a>
    ) : (
      <span className="text-xs text-[#1E1F2B]/45">No source link</span>
    )}
  </article>
);

export const DoneCanvas: React.FC<DoneCanvasProps> = ({
  threadId,
  briefText,
  mapOutput,
  consensusMap,
  pauseCount,
  adviceExplanation,
  adviceOptions,
  advicePlan,
  adviseAnswer,
  interpretation,
  subQuestions,
  clarifications,
  criticIssues,
  criticRevised,
  criticSkipped = false,
  fromCache = false,
  onStartNewBrief,
}) => {
  const [activeMobileColumn, setActiveMobileColumn] =
    useState<ColumnKey>("agreed");
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);
  const [focusedColumn, setFocusedColumn] = useState<ColumnKey | null>(null);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setPinnedIds(new Set());
    setFocusedColumn(null);
    setTraceOpen(false);
    setActiveMobileColumn("agreed");
    setCopiedPlan(false);
    setCopiedLink(false);
  }, [threadId]);

  const allClaimItems = [
    ...consensusMap.agreed,
    ...consensusMap.contested,
    ...consensusMap.thinEvidence,
  ];
  const totalClaims = allClaimItems.length;
  const pinnedClaims = allClaimItems.filter((c) => pinnedIds.has(c.id));

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const displayedPlan = advicePlan;

  const activeColConfig =
    COLUMNS.find((c) => c.key === activeMobileColumn) ?? COLUMNS[0];

  const hasAdvice = Boolean(
    adviceExplanation ||
      (adviceOptions && adviceOptions.length > 0) ||
      displayedPlan
  );

  const hasTrace = Boolean(
    interpretation ||
      (subQuestions && subQuestions.length > 0) ||
      (clarifications && clarifications.length > 0) ||
      criticIssues ||
      criticSkipped
  );

  const buildMarkdownExport = (): string => {
    const sections: string[] = [];
    if (briefText) {
      sections.push(`# ${briefText.trim()}`);
    }
    if (pinnedClaims.length > 0) {
      const lines = pinnedClaims.map((c) =>
        c.sourceUrl
          ? `- ${c.text} [${c.sourceTitle || c.sourceDomain || c.sourceUrl}](${c.sourceUrl})`
          : `- ${c.text}`
      );
      sections.push(`## Pinned highlights\n\n${lines.join("\n")}`);
    }
    if (mapOutput && mapOutput.trim()) {
      sections.push(mapOutput.trim());
    }
    if (displayedPlan && displayedPlan.trim()) {
      sections.push(`## Plan\n\n${displayedPlan.trim()}`);
    }
    return sections.join("\n\n").trim();
  };

  const handleCopyPlan = async () => {
    const content =
      pinnedClaims.length > 0
        ? buildMarkdownExport()
        : displayedPlan?.trim() || buildMarkdownExport();
    if (!content) return;
    const ok = await copyTextSafe(content);
    if (ok) {
      setCopiedPlan(true);
      setTimeout(() => setCopiedPlan(false), 2000);
    }
  };

  const handleDownloadMd = () => {
    const content = buildMarkdownExport();
    if (!content) return;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `andon-${threadId || "brief"}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleShareLink = async () => {
    const url = new URL(window.location.href);
    if (threadId) {
      url.searchParams.set("brief", threadId);
    }
    const ok = await copyTextSafe(url.toString());
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const copyLabel =
    pinnedClaims.length > 0
      ? "Copy with pins"
      : displayedPlan
      ? "Copy plan"
      : "Copy map";

  return (
    <section
      id="done-screen-container"
      className="max-w-[1200px] mx-auto w-full flex flex-col gap-8"
    >
      {/* Top toolbar + heading */}
      <div className="flex flex-col gap-4 animate-rise">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#1E1F2B]/50 tabular-nums">
            <span id="claims-synthesized-badge">
              {totalClaims} {totalClaims === 1 ? "claim" : "claims"} synthesized
            </span>
            <span aria-hidden="true" className="mx-2 text-[#1E1F2B]/30">
              ·
            </span>
            <span id="questions-asked-badge-done">
              {pauseCount} {pauseCount === 1 ? "question" : "questions"} asked
              this run
            </span>
            {pinnedClaims.length > 0 && (
              <>
                <span aria-hidden="true" className="mx-2 text-[#1E1F2B]/30">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setPinnedIds(new Set())}
                  title="Click to clear pinned claims"
                  className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                  style={{ color: "#4B63B6" }}
                >
                  <Bookmark className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>{pinnedClaims.length} pinned</span>
                </button>
              </>
            )}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyPlan}
              disabled={!mapOutput && !advicePlan}
              className="glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#1E1F2B]/80 hover:text-[#1E1F2B] hover:brightness-105 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {copiedPlan ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedPlan ? "Copied" : copyLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMd}
              disabled={!mapOutput && !advicePlan}
              className="glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#1E1F2B]/80 hover:text-[#1E1F2B] hover:brightness-105 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download .md</span>
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className="glass inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#1E1F2B]/80 hover:text-[#1E1F2B] hover:brightness-105 transition cursor-pointer whitespace-nowrap"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedLink ? "Link copied" : "Share link"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "#4B63B6" }}
          >
            The map
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#1E1F2B]">
            {briefText ? briefText : "Evidence across your brief"}
          </h1>

          {interpretation && (
            <div className="flex flex-col gap-2 pt-0.5 max-w-3xl">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[13px] leading-relaxed text-[#1E1F2B]/60">
                <span>
                  <span className="font-medium text-[#1E1F2B]/75">
                    Assuming:
                  </span>{" "}
                  {interpretation}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Evidence Balance Bar */}
      {totalClaims > 0 && (
        <div className="glass rounded-2xl px-4 py-3.5 sm:px-5 shadow-sm shadow-indigo-100/50 flex flex-col gap-2.5 animate-rise">
          <div className="h-2.5 rounded-full overflow-hidden flex gap-[2px] bg-[#1E1F2B]/[0.05]">
            {COLUMNS.map((col) => {
              const count = consensusMap[col.key].length;
              if (count === 0) return null;
              const pct = Math.round((count / totalClaims) * 100);
              const isDimmed =
                focusedColumn !== null && focusedColumn !== col.key;
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() =>
                    setFocusedColumn((prev) =>
                      prev === col.key ? null : col.key
                    )
                  }
                  title={`${col.title}: ${count} (${pct}%). Click to focus.`}
                  aria-label={`Focus ${col.title}: ${count} claims (${pct}%)`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-opacity cursor-pointer"
                  style={{
                    width: `${(count / totalClaims) * 100}%`,
                    background: col.badgeBg,
                    opacity: isDimmed ? 0.3 : 1,
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {COLUMNS.map((col) => {
                const count = consensusMap[col.key].length;
                const pct =
                  totalClaims > 0 ? Math.round((count / totalClaims) * 100) : 0;
                const isFocused = focusedColumn === col.key;
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() =>
                      setFocusedColumn((prev) =>
                        prev === col.key ? null : col.key
                      )
                    }
                    className={`inline-flex items-center gap-1.5 cursor-pointer transition rounded-full px-1.5 py-0.5 ${
                      isFocused
                        ? "bg-[#1E1F2B]/[0.06] font-semibold text-[#1E1F2B]"
                        : "text-[#1E1F2B]/60 hover:text-[#1E1F2B]"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ background: col.badgeBg }}
                      aria-hidden="true"
                    />
                    <span>{col.title}</span>
                    <span className="tabular-nums text-[#1E1F2B]/45">
                      {pct}% ({count})
                    </span>
                  </button>
                );
              })}
            </div>
            {focusedColumn && (
              <button
                type="button"
                onClick={() => setFocusedColumn(null)}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: "#4B63B6" }}
              >
                Show all
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile tabs */}
      <div
        className="flex md:hidden items-center gap-1.5 glass rounded-full p-1"
        role="tablist"
        aria-label="Evidence sections"
      >
        {COLUMNS.map((col) => {
          const isActive = col.key === activeMobileColumn;
          const count = consensusMap[col.key].length;
          return (
            <button
              key={col.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveMobileColumn(col.key)}
              className={`flex-1 px-2 py-2 rounded-full text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate ${
                isActive ? "shadow-sm" : "text-[#1E1F2B]/60 hover:text-[#1E1F2B]"
              }`}
              style={
                isActive
                  ? { background: col.badgeBg, color: col.badgeText }
                  : undefined
              }
            >
              {col.title} ({count})
            </button>
          );
        })}
      </div>

      {/* Mobile active column */}
      <div className="flex flex-col gap-3 md:hidden" role="tabpanel">
        {consensusMap[activeColConfig.key].length === 0 ? (
          <div className="glass rounded-2xl p-4 text-[14px] text-[#1E1F2B]/50">
            {activeColConfig.emptyText}
          </div>
        ) : (
          consensusMap[activeColConfig.key].map((claim, idx) => (
            <ClaimCard
              key={claim.id}
              claim={claim}
              delayMs={idx * 55}
              pinned={pinnedIds.has(claim.id)}
              onTogglePin={togglePin}
            />
          ))
        )}
      </div>

      {/* Desktop three-column grid */}
      <div className="hidden md:grid md:grid-cols-3 gap-5 items-start">
        {COLUMNS.map((col, colIdx) => {
          const items = consensusMap[col.key];
          const isDimmed =
            focusedColumn !== null && focusedColumn !== col.key;
          return (
            <div
              key={col.key}
              id={`column-${col.key === "thinEvidence" ? "thin-evidence" : col.key}`}
              className={`flex flex-col gap-3 transition-opacity duration-200 ${
                isDimmed ? "opacity-35" : "opacity-100"
              }`}
            >
              <div className="flex items-center justify-between px-1 mb-1">
                <button
                  type="button"
                  onClick={() =>
                    setFocusedColumn((prev) =>
                      prev === col.key ? null : col.key
                    )
                  }
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition hover:brightness-105"
                  style={{ background: col.badgeBg, color: col.badgeText }}
                >
                  {col.title}
                </button>
                <span className="text-xs text-[#1E1F2B]/50 tabular-nums">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="glass rounded-2xl p-4 text-[14px] text-[#1E1F2B]/50">
                  {col.emptyText}
                </div>
              ) : (
                items.map((claim, idx) => (
                  <ClaimCard
                    key={claim.id}
                    claim={claim}
                    delayMs={(colIdx * 2 + idx) * 55}
                    pinned={pinnedIds.has(claim.id)}
                    onTogglePin={togglePin}
                  />
                ))
              )}
            </div>
          );
        })}
      </div>

      {/* Optional Advice section (rendered only when real API advice data is present) */}
      {hasAdvice && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start pt-2">
          <div className="flex flex-col gap-4">
            {adviceExplanation && (
              <div className="glass rounded-2xl p-5 shadow-lg shadow-indigo-200/40">
                <span
                  className="text-xs font-semibold uppercase tracking-wider block mb-2"
                  style={{ color: "#4B63B6" }}
                >
                  Why this matters
                </span>
                <p className="text-[15px] leading-relaxed text-[#1E1F2B]/65">
                  {adviceExplanation}
                </p>
              </div>
            )}

            {adviceOptions && adviceOptions.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs text-[#1E1F2B]/50 px-1">
                  Options considered
                </p>
                {adviceOptions.map((option, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <div
                      key={option.id || option.label}
                      className="glass rounded-2xl p-4 text-left flex items-center gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0 mt-0.5"
                          style={{ background: "#7C5CD6" }}
                        >
                          {letter}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14px] font-medium text-[#1E1F2B]">
                              {option.label}
                            </span>
                          </div>
                          {option.description && (
                            <p className="text-xs text-[#1E1F2B]/55 mt-1 leading-relaxed">
                              {option.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {displayedPlan && (
            <div
              className="glass-ivory rounded-3xl p-6 sm:p-7 flex flex-col gap-4"
              style={{
                boxShadow:
                  "0 0 0 1px rgba(203,216,59,0.3), 0 20px 50px rgba(168,138,237,0.18)",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex flex-col gap-1">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "#4B63B6" }}
                  >
                    <Sparkles
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: "#7C5CD6" }}
                      aria-hidden="true"
                    />
                    <span>Your plan</span>
                  </span>
                </div>
              </div>
              {renderPlanMarkdown(displayedPlan)}
            </div>
          )}
        </div>
      )}

      {/* Collapsible decision trace ("How it got here") */}
      {hasTrace && (
        <div className="glass rounded-2xl overflow-hidden shadow-sm shadow-indigo-100/50">
          <button
            type="button"
            aria-expanded={traceOpen}
            onClick={() => setTraceOpen((open) => !open)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:brightness-105 transition"
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "#4B63B6" }}
              >
                How it got here
              </span>
              <span className="text-xs text-[#1E1F2B]/50">
                {subQuestions && subQuestions.length > 0
                  ? `${subQuestions.length} ${subQuestions.length === 1 ? "search" : "searches"}`
                  : "Trace"}
                {criticRevised ? " · Revised after review" : ""}
                {fromCache ? " · Cached" : ""}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#1E1F2B]/50 shrink-0 transition-transform ${
                traceOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {traceOpen && (
            <div className="px-5 pb-5 pt-1 flex flex-col gap-5 border-t border-white/60 text-[13px] sm:text-[14px] leading-relaxed text-[#1E1F2B]/75">
              {interpretation && (
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
                    Scope assumption
                  </span>
                  <p>{interpretation}</p>
                </div>
              )}

              {subQuestions && subQuestions.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
                    Sub-questions searched
                  </span>
                  <ol className="flex flex-col gap-1.5">
                    {subQuestions.map((sq, idx) => (
                      <li key={`${idx}-${sq}`} className="flex items-start gap-2.5">
                        <span className="text-xs font-semibold text-[#1E1F2B]/40 tabular-nums mt-0.5">
                          {idx + 1}.
                        </span>
                        <span>{sq}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
                  Pauses &amp; steers
                </span>
                {clarifications && clarifications.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {clarifications.map((item, idx) => (
                      <div
                        key={`${idx}-${item.asked_by}`}
                        className="rounded-xl bg-white/45 px-3.5 py-2.5 flex flex-col gap-1"
                      >
                        <p className="text-xs text-[#1E1F2B]/55">
                          {item.text}
                        </p>
                        <p className="text-[13px] font-medium text-[#1E1F2B]">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#1E1F2B]/55">
                    No pauses needed. Every required fact was publicly
                    searchable.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45">
                  Map critic review
                </span>
                {criticIssues ? (
                  <p>
                    <span className="font-medium text-[#1E1F2B]">
                      {criticRevised
                        ? "Revised after review: "
                        : "Flagged during review: "}
                    </span>
                    {criticIssues}
                  </p>
                ) : criticSkipped ? (
                  <p className="text-[#1E1F2B]/55">
                    Skipped review pass: fewer than 3 claims extracted.
                  </p>
                ) : (
                  <p className="text-[#1E1F2B]/55">
                    Categorization passed review with no revisions needed.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Centered bottom action */}
      <div className="flex justify-center pt-2 pb-4">
        <button
          id="start-new-brief-btn"
          type="button"
          onClick={onStartNewBrief}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold text-white transition hover:brightness-105 active:scale-[0.98] cursor-pointer"
          style={{
            background: "#7C5CD6",
            boxShadow: "0 6px 18px rgba(124,92,214,0.34)",
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Start a new brief</span>
        </button>
      </div>
    </section>
  );
};
