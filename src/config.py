import os
from pathlib import Path

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_ollama import ChatOllama

load_dotenv()

# ---------------------------------------------------------------------------
# Provider switch
# ---------------------------------------------------------------------------
MODEL_PROVIDER = os.getenv("MODEL_PROVIDER", "groq")  # "groq" | "ollama"
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = "openai/gpt-oss-120b"
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.1")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

# ---------------------------------------------------------------------------
# Token budgets (4-stage MVP)
# ---------------------------------------------------------------------------
MAX_TOKENS_SCOPE = 900
MAX_TOKENS_EXTRACT = 900
MAX_TOKENS_MAP = 1200
MAX_TOKENS_ADVISE = 700
SEARCH_RESULTS = 5
SNIPPET_CHARS = 300
REASONING_EFFORT = "low"

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "checkpoints.sqlite"
OUTPUT_DIR = ROOT / "output"
BRIEFS_PATH = ROOT / "data" / "briefs.json"

# ---------------------------------------------------------------------------
# Key / provider validation
# ---------------------------------------------------------------------------

def require_keys() -> None:
    """Validate that the chosen provider has what it needs to run."""
    if MODEL_PROVIDER == "groq":
        if not GROQ_API_KEY:
            raise RuntimeError(
                "GROQ_API_KEY is not set. Add it to .env in the project root. "
                "Get a free key at https://console.groq.com/keys"
            )
    elif MODEL_PROVIDER == "ollama":
        print(
            f"Using Ollama provider — assuming Ollama is running locally with "
            f"'{OLLAMA_MODEL}' already pulled (ollama pull {OLLAMA_MODEL})."
        )


# ---------------------------------------------------------------------------
# LLM / structured-output helpers
# ---------------------------------------------------------------------------

def make_llm(max_tokens: int):
    """Return a chat model for the current provider."""
    if MODEL_PROVIDER == "groq":
        return ChatGroq(
            model=GROQ_MODEL,
            api_key=GROQ_API_KEY,
            temperature=0.0,
            max_tokens=max_tokens,
            reasoning_effort=REASONING_EFFORT,
            max_retries=6,
        )
    elif MODEL_PROVIDER == "ollama":
        return ChatOllama(
            model=OLLAMA_MODEL,
            base_url=OLLAMA_BASE_URL,
            temperature=0.0,
            num_predict=max_tokens,
        )
    else:
        raise ValueError(f"Unknown MODEL_PROVIDER: {MODEL_PROVIDER}")


def structured(schema, max_tokens: int):
    """Return an LLM bound to produce structured output matching `schema`."""
    return make_llm(max_tokens).with_structured_output(
        schema, method="json_schema", strict=True
    )
