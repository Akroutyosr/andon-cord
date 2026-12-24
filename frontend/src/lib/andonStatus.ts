import { ThreadStatus } from "../types";

export interface AndonStatusMeta {
  label: string;
  bg: string;
  dot: string;
  pulse?: boolean;
}

export const ANDON_STATUS_META: Record<ThreadStatus | "idle", AndonStatusMeta> = {
  idle: {
    label: "Idle",
    bg: "rgba(30,31,43,0.08)",
    dot: "#1E1F2B",
  },
  running: {
    label: "Researching...",
    bg: "rgba(168,138,237,0.16)",
    dot: "#A88AED",
    pulse: true,
  },
  paused: {
    label: "Waiting on you",
    bg: "rgba(203,216,59,0.22)",
    dot: "#CBD83B",
  },
  done: {
    label: "Done",
    bg: "rgba(75,99,182,0.14)",
    dot: "#4B63B6",
  },
};

export function getAndonStatusMeta(status: ThreadStatus | "idle"): AndonStatusMeta {
  return ANDON_STATUS_META[status] ?? ANDON_STATUS_META.idle;
}
