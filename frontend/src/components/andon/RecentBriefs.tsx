import React from "react";
import { X } from "lucide-react";
import { RecentBriefEntry } from "../../types";
import { getAndonStatusMeta } from "../../lib/andonStatus";
import { formatShortDate } from "../../lib/briefHistory";

interface RecentBriefsProps {
  entries: RecentBriefEntry[];
  onSelect: (entry: RecentBriefEntry) => void;
  onDelete: (threadId: string) => void;
}

export const RecentBriefs: React.FC<RecentBriefsProps> = ({
  entries,
  onSelect,
  onDelete,
}) => {
  if (entries.length === 0) return null;

  return (
    <section
      aria-label="Recent briefs"
      className="w-full max-w-[1180px] mx-auto mt-10 sm:mt-12 animate-rise"
      style={{ animationDelay: "80ms" }}
    >
      <h2
        className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color: "#4B63B6" }}
      >
        Recent briefs
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {entries.map((entry) => {
          const meta = getAndonStatusMeta(entry.status);
          const snippet =
            entry.brief.length > 96
              ? `${entry.brief.slice(0, 96).trimEnd()}…`
              : entry.brief;

          return (
            <div
              key={entry.thread_id}
              className="group relative glass rounded-2xl shadow-sm shadow-indigo-100/50 transition hover:brightness-[1.03] hover:shadow-lg hover:shadow-indigo-200/40"
            >
              <button
                type="button"
                onClick={() => onSelect(entry)}
                className="w-full h-full p-4 pr-10 text-left flex flex-col justify-between gap-3 cursor-pointer rounded-2xl"
              >
                <p className="text-[14px] leading-relaxed text-[#1E1F2B] line-clamp-2">
                  {snippet}
                </p>

                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-[#1E1F2B]/80 whitespace-nowrap"
                    style={{ background: meta.bg }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: meta.dot }}
                      aria-hidden="true"
                    />
                    <span>{meta.label}</span>
                  </span>

                  <span className="text-xs text-[#1E1F2B]/45 tabular-nums whitespace-nowrap">
                    {formatShortDate(entry.updatedAt)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(entry.thread_id);
                }}
                aria-label="Remove brief"
                title="Remove brief"
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center text-[#1E1F2B]/35 hover:text-[#1E1F2B] hover:bg-[#1E1F2B]/[0.06] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
