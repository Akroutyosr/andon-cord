import time

from ddgs import DDGS

from src.config import SEARCH_RESULTS, SNIPPET_CHARS


def web_search(query: str, k: int | None = None) -> list[dict]:
    """Search the web using DuckDuckGo. Returns [] on any failure — never raises."""
    if k is None:
        k = SEARCH_RESULTS
    try:
        for attempt in range(3):
            try:
                results = DDGS().text(query, max_results=k)
                return [
                    {
                        "title": r.get("title", ""),
                        "url": r.get("href", ""),
                        "snippet": r.get("body", "")[:SNIPPET_CHARS],
                    }
                    for r in results
                ]
            except Exception:
                if attempt < 2:
                    time.sleep(2.0 * (attempt + 1))
        return []
    except Exception:
        return []


if __name__ == "__main__":
    results = web_search("UPI autopay mandate limit 2026")
    for i, r in enumerate(results, 1):
        print(f"{i}. {r['title']}")
        print(f"   {r['url']}")
        print(f"   {r['snippet']}\n")
