import { ConsensusMap, ClaimItem } from "../types";

export function parseMapOutput(markdown: string | null | undefined): ConsensusMap {
  const result: ConsensusMap = {
    agreed: [],
    contested: [],
    thinEvidence: [],
  };

  if (!markdown || typeof markdown !== "string") {
    return result;
  }

  const lines = markdown.split("\n");
  let currentSection: "agreed" | "contested" | "thinEvidence" | null = null;
  let counter = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^#{1,6}\s+agreed\b/i.test(trimmed)) {
      currentSection = "agreed";
      continue;
    } else if (/^#{1,6}\s+contested\b/i.test(trimmed)) {
      currentSection = "contested";
      continue;
    } else if (/^#{1,6}\s+thin(?:\s+evidence)?\b/i.test(trimmed)) {
      currentSection = "thinEvidence";
      continue;
    } else if (/^#{1,6}\s+/.test(trimmed)) {
      currentSection = null;
      continue;
    }

    if (currentSection && (trimmed.startsWith("-") || trimmed.startsWith("*") || /^\d+\./.test(trimmed))) {
      const cleanLine = trimmed.replace(/^[-*]\s+|\d+\.\s+/, "").trim();
      if (!cleanLine) continue;

      counter++;
      const parsedItem = extractClaimAndSource(cleanLine, `claim-${counter}`);
      result[currentSection].push(parsedItem);
    }
  }

  return result;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function extractClaimAndSource(rawText: string, fallbackId: string): ClaimItem {
  // Try matching markdown link: [title](url) — supports balanced parens in URL (e.g. Wikipedia)
  const mdLinkRegex = /\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/;
  const mdMatch = rawText.match(mdLinkRegex);

  if (mdMatch && isSafeHttpUrl(mdMatch[2].trim())) {
    const sourceTitle = mdMatch[1].trim();
    const sourceUrl = mdMatch[2].trim();
    const sourceDomain = extractDomain(sourceUrl);
    const text = rawText
      .replace(mdMatch[0], "")
      .replace(/\(\s*\)\s*$/, "")
      .trim()
      .replace(/[—–\-]\s*$/, "")
      .trim();
    return {
      id: fallbackId,
      text: text || sourceTitle,
      sourceUrl,
      sourceTitle: sourceTitle || sourceDomain || formatDisplayUrl(sourceUrl),
      sourceDomain,
    };
  }

  // Try matching raw URL
  const rawUrlRegex = /(https?:\/\/[^\s]+)/;
  const urlMatch = rawText.match(rawUrlRegex);

  if (urlMatch) {
    const candidateUrl = urlMatch[1].trim().replace(/[),.]+$/, "");
    if (isSafeHttpUrl(candidateUrl)) {
      const sourceDomain = extractDomain(candidateUrl);
      const text = rawText.replace(candidateUrl, "").trim().replace(/[—–\-]\s*$/, "").trim();
      return {
        id: fallbackId,
        text: text || "Research finding synthesized from primary evidence.",
        sourceUrl: candidateUrl,
        sourceTitle: formatDisplayUrl(candidateUrl),
        sourceDomain,
      };
    }
  }

  // No URL found
  return {
    id: fallbackId,
    text: rawText,
    sourceUrl: null,
    sourceTitle: null,
    sourceDomain: null,
  };
}

export function extractDomain(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, "");
  } catch {
    return null;
  }
}

export function formatDisplayUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.length > 24 ? parsed.pathname.slice(0, 24) + "..." : parsed.pathname;
    return `${parsed.hostname}${pathname !== "/" ? pathname : ""}`;
  } catch {
    return url.replace(/^https?:\/\//, "").slice(0, 32);
  }
}
