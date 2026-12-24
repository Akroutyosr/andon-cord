import React from "react";
import { Plus } from "lucide-react";
import { ThreadStatus } from "../../types";
import { getAndonStatusMeta } from "../../lib/andonStatus";

interface TopBarProps {
  status: ThreadStatus | "idle";
  onNewBrief: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ status, onNewBrief }) => {
  const meta = getAndonStatusMeta(status);

  return (
    <header className="w-full flex justify-center px-3 sm:px-6 pt-5 pb-2 shrink-0">
      <nav
        aria-label="Primary"
        className="glass rounded-full pl-4 sm:pl-5 pr-1.5 sm:pr-2 py-2 flex items-center gap-1.5 sm:gap-3 shadow-lg shadow-indigo-200/40 max-w-full"
      >
        <button
          type="button"
          onClick={onNewBrief}
          className="flex items-center gap-2 sm:gap-2.5 text-[#1E1F2B] font-display font-semibold text-sm sm:text-[15px] whitespace-nowrap shrink-0 cursor-pointer rounded-full pr-0.5 sm:pr-1"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ background: "#A88AED" }}
            aria-hidden="true"
          />
          <span>Andon Cord</span>
        </button>

        <span
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-medium text-[#1E1F2B]/80 whitespace-nowrap shrink-0"
          style={{ background: meta.bg }}
        >
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            {meta.pulse && (
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ background: meta.dot }}
              />
            )}
            <span
              className="relative inline-flex rounded-full h-2 w-2"
              style={{ background: meta.dot }}
            />
          </span>
          <span>{meta.label}</span>
        </span>

        <button
          id="nav-new-brief"
          type="button"
          onClick={onNewBrief}
          className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-semibold text-white whitespace-nowrap shrink-0 transition hover:brightness-105 active:scale-[0.98] cursor-pointer"
          style={{
            background: "#7C5CD6",
            boxShadow: "0 6px 18px rgba(124,92,214,0.34)",
          }}
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>New Brief</span>
        </button>
      </nav>
    </header>
  );
};
