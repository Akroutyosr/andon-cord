import { RecentBriefEntry } from "../types";

const HISTORY_STORAGE_KEY = "andon_recent_briefs";
const ACTIVE_THREAD_KEY = "andon_active_thread_id";
const MAX_RECENT_BRIEFS = 9;

export function loadRecentBriefs(): RecentBriefEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validStatuses = new Set(["running", "paused", "done"]);
    return parsed
      .filter(
        (item): item is RecentBriefEntry =>
          item &&
          typeof item.thread_id === "string" &&
          typeof item.brief === "string" &&
          typeof item.status === "string" &&
          validStatuses.has(item.status)
      )
      .slice(0, MAX_RECENT_BRIEFS);
  } catch {
    return [];
  }
}

export function saveRecentBrief(entry: RecentBriefEntry): RecentBriefEntry[] {
  const existing = loadRecentBriefs().filter(
    (item) => item.thread_id !== entry.thread_id
  );
  const next = [entry, ...existing].slice(0, MAX_RECENT_BRIEFS);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeRecentBrief(threadId: string): RecentBriefEntry[] {
  const next = loadRecentBriefs().filter((item) => item.thread_id !== threadId);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadActiveThreadId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_THREAD_KEY);
  } catch {
    return null;
  }
}

export function saveActiveThreadId(threadId: string | null): void {
  try {
    if (threadId) {
      window.localStorage.setItem(ACTIVE_THREAD_KEY, threadId);
    } else {
      window.localStorage.removeItem(ACTIVE_THREAD_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function formatShortDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}
