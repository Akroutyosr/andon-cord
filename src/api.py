from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Andon Cord")

# TEMPORARY: allow all origins — tighten once frontend hosting is known
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / response models (strict mode: no Optional, no defaults)
# ---------------------------------------------------------------------------

class BriefRequest(BaseModel):
    """Body for starting a new research run."""
    brief: str = Field(description="The research brief from the user.")


class BriefResponse(BaseModel):
    """Response after starting a new run."""
    thread_id: str = Field(description="Thread ID for tracking this run.")


class StatusResponse(BaseModel):
    """Current status of a research run."""
    status: str = Field(
        description="One of 'running', 'paused', or 'done'."
    )
    pending_question: str = Field(
        description="The clarifying question to ask the human. Empty string when status is not 'paused'."
    )
    map_output: str = Field(
        description="The final map output when status is 'done'. Empty string otherwise."
    )


class AnswerRequest(BaseModel):
    """Body for submitting a human answer."""
    answer: str = Field(description="The human's answer to the pending question.")


class AnswerResponse(BaseModel):
    """Response after submitting an answer."""
    status: str = Field(
        description="One of 'running', 'paused', or 'done'."
    )
    pending_question: str = Field(
        description="The next clarifying question if status is 'paused'. Empty string otherwise."
    )
    map_output: str = Field(
        description="The final map output when status is 'done'. Empty string otherwise."
    )


# ---------------------------------------------------------------------------
# Endpoints — placeholder wiring, TODO: connect to real graph once
# cord.py / graph.py exist
# ---------------------------------------------------------------------------

@app.post("/briefs", response_model=BriefResponse)
async def start_brief(req: BriefRequest):
    """Start a new research run."""
    # TODO: wire to real graph once cord.py/graph.py exist
    # Should: create a thread, invoke the graph with req.brief, return thread_id
    thread_id = "placeholder-thread-id"
    return BriefResponse(thread_id=thread_id)


@app.get("/briefs/{thread_id}", response_model=StatusResponse)
async def get_status(thread_id: str):
    """Get the current status of a research run."""
    # TODO: wire to real graph once cord.py/graph.py exist
    # Should: load checkpoint for thread_id, inspect state, return status
    return StatusResponse(
        status="running",
        pending_question="",
        map_output="",
    )


@app.post("/briefs/{thread_id}/answer", response_model=AnswerResponse)
async def submit_answer(thread_id: str, req: AnswerRequest):
    """Submit a human answer and resume the run."""
    # TODO: wire to real graph once cord.py/graph.py exist
    # Should: inject req.answer into checkpoint, resume graph, return new status
    return AnswerResponse(
        status="running",
        pending_question="",
        map_output="",
    )
