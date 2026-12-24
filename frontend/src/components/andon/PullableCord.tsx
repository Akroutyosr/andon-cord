import React, { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

interface Scenario {
  mode: "pull" | "skip";
  badge: string;
  line: string;
  sub: string;
}

const SCENARIOS: Scenario[] = [
  {
    mode: "pull",
    badge: "Cord pulled!",
    line: "Solo weekend build or 20-person launch?",
    sub: "Private constraint, so I'll pause and ask once.",
  },
  {
    mode: "skip",
    badge: "Line keeps moving",
    line: "REST vs gRPC benchmarks? I got this.",
    sub: "Public facts. No reason to bug you.",
  },
  {
    mode: "pull",
    badge: "Cord pulled!",
    line: "What does your product actually do, and who are you competing with?",
    sub: "Missing context. One quick steer unlocks everything.",
  },
  {
    mode: "skip",
    badge: "Line keeps moving",
    line: "Does Postgres index slow down writes?",
    sub: "Searchable in seconds, staying quiet.",
  },
];

const SPARK_OFFSETS = [
  { tx: "-28px", ty: "-24px", color: "#CBD83B" },
  { tx: "28px", ty: "-22px", color: "#A88AED" },
  { tx: "-34px", ty: "6px", color: "#7CB8C0" },
  { tx: "34px", ty: "10px", color: "#CBD83B" },
  { tx: "0px", ty: "-34px", color: "#7C5CD6" },
];

export const PullableCord: React.FC = () => {
  const [pullCount, setPullCount] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [sparkKey, setSparkKey] = useState(0);
  const pullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (pullTimerRef.current) {
        clearTimeout(pullTimerRef.current);
      }
    };
  }, []);

  const activeIndex = pullCount % SCENARIOS.length;
  const scenario = SCENARIOS[activeIndex];
  const lampOn = scenario.mode === "pull";

  const handlePull = () => {
    if (pullTimerRef.current) {
      clearTimeout(pullTimerRef.current);
    }
    setIsPulling(true);
    setPullCount((n) => n + 1);
    setSparkKey((k) => k + 1);
    pullTimerRef.current = setTimeout(() => {
      setIsPulling(false);
      pullTimerRef.current = null;
    }, 320);
  };

  return (
    <div className="flex flex-col items-center justify-center relative select-none py-4">
      {/* Ambient sunny halo behind the toy */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full blur-3xl opacity-65 pointer-events-none transition-all duration-500"
        style={{
          background: lampOn
            ? "radial-gradient(circle at 50% 35%, rgba(203,216,59,0.6), rgba(168,138,237,0.35) 55%, transparent 72%)"
            : "radial-gradient(circle at 50% 35%, rgba(124,184,192,0.55), rgba(168,138,237,0.35) 55%, transparent 72%)",
        }}
      />

      {/* Fixture frame */}
      <div className="relative flex flex-col items-center w-full max-w-[340px]">
        {/* Ceiling mount + signal lamp housing */}
        <div className="glass rounded-full px-5 py-2.5 shadow-lg shadow-indigo-200/40 flex items-center gap-3 z-10">
          <span className="relative flex h-4 w-4 shrink-0">
            <span
              className={`inline-flex h-4 w-4 rounded-full transition-colors duration-300 ${
                lampOn ? "animate-lamp" : "animate-pulse"
              }`}
              style={{
                background: lampOn ? "#CBD83B" : "#7CB8C0",
                boxShadow: lampOn
                  ? "0 0 18px rgba(203,216,59,0.85)"
                  : "0 0 14px rgba(124,184,192,0.65)",
              }}
            />
          </span>
          <span
            className="font-display text-xs font-semibold uppercase tracking-wider"
            style={{ color: lampOn ? "#1E1F2B" : "#4B63B6" }}
          >
            {scenario.badge}
          </span>
          {pullCount > 0 && (
            <span className="text-[11px] font-semibold text-[#1E1F2B]/50 tabular-nums bg-white/70 px-2 py-0.5 rounded-full">
              ×{pullCount}
            </span>
          )}
        </div>

        {/* Swaying pullable cord */}
        <button
          type="button"
          onClick={handlePull}
          aria-label="Pull the Andon Cord for an example"
          title="Pull me!"
          className="group relative flex flex-col items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A88AED] rounded-full -mt-1 pb-2"
        >
          {/* Cord line + handle knob swaying together as one unit */}
          <span
            className={`flex flex-col items-center origin-top ${
              isPulling ? "" : "animate-sway"
            }`}
          >
            <span
              className="w-[3px] rounded-full transition-all duration-300 ease-out"
              style={{
                height: isPulling ? "96px" : "68px",
                background:
                  "linear-gradient(180deg, rgba(30,31,43,0.28), rgba(124,92,214,0.85))",
              }}
            />

            {/* Tactile handle knob */}
            <span
              className="relative -mt-1 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
              style={{
                transform: isPulling ? "translateY(4px) scale(0.95)" : undefined,
                background: lampOn
                  ? "linear-gradient(145deg, #E2ED61, #CBD83B)"
                  : "linear-gradient(145deg, #9B7CE8, #7C5CD6)",
                boxShadow: lampOn
                  ? "0 10px 26px rgba(203,216,59,0.55), inset 0 2px 4px rgba(255,255,255,0.65)"
                  : "0 10px 26px rgba(124,92,214,0.42), inset 0 2px 4px rgba(255,255,255,0.45)",
              }}
            >
              <Sparkles
                className="w-5 h-5"
                style={{ color: lampOn ? "#1E1F2B" : "#FFFFFF" }}
                aria-hidden="true"
              />

              {/* Burst sparkles on each pull */}
              {pullCount > 0 && (
                <span
                  key={sparkKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {SPARK_OFFSETS.map((s, idx) => (
                    <span
                      key={idx}
                      className="absolute w-2 h-2 rounded-full animate-sparkle"
                      style={
                        {
                          background: s.color,
                          "--tx": s.tx,
                          "--ty": s.ty,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </span>
              )}
            </span>
          </span>

          <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E1F2B]/45 group-hover:text-[#7C5CD6] transition">
            {pullCount === 0 ? "Pull the cord" : "Pull again"}
          </span>
        </button>

        {/* Playful example card reacting to every pull */}
        <div
          key={pullCount}
          className={`mt-4 w-full rounded-3xl p-5 text-center shadow-xl shadow-indigo-200/40 animate-rise ${
            lampOn ? "glass-ivory" : "glass"
          }`}
          style={{
            boxShadow: lampOn
              ? "0 0 0 1.5px rgba(203,216,59,0.5), 0 18px 40px rgba(168,138,237,0.18)"
              : "0 0 0 1px rgba(255,255,255,0.9), 0 18px 40px rgba(124,184,192,0.18)",
          }}
        >
          <p className="font-display text-[17px] font-semibold text-[#1E1F2B] leading-snug">
            “{scenario.line}”
          </p>
          <p className="text-xs text-[#1E1F2B]/60 mt-2 leading-relaxed">
            {scenario.sub}
          </p>
        </div>
      </div>
    </div>
  );
};
