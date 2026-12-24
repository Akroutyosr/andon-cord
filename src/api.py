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
    status: str = Field(description="Current status: 'paused', 'done', or 'error'.")
    paused_at: str = Field(description="'scope', 'advise', or '' when not paused.")
    pending_question: str = Field(description="Clarifying question if paused, empty string if done.")
    map_output: str = Field(description="Final map output if done, empty string if paused.")
    advice_explanation: str = Field(description="Advise explanation if reached, empty string otherwise.")
    advice_options: list[str] = Field(description="Advise options if reached, empty list otherwise.")
    advice_plan: str = Field(description="Advise plan if reached and not paused, empty string otherwise.")
    error: str = Field(description="Error message if status is 'error', empty string otherwise.")


class StatusResponse(BaseModel):
    """Current status of a research run."""
    status: str = Field(description="One of 'paused', 'done', 'not_found', or 'error'.")
    paused_at: str = Field(description="'scope', 'advise', or '' when not paused.")
    pending_question: str = Field(description="Clarifying question if paused, empty string if done.")
    map_output: str = Field(description="Final map output if done, empty string otherwise.")
    advice_explanation: str = Field(description="Advise explanation if reached, empty string otherwise.")
    advice_options: list[str] = Field(description="Advise options if reached, empty list otherwise.")
    advice_plan: str = Field(description="Advise plan if reached and not paused, empty string otherwise.")
    error: str = Field(description="Error message if status is 'error', empty string otherwise.")


class AnswerRequest(BaseModel):
    """Body for submitting a human answer."""
    answer: str = Field(description="The human's answer to the pending question.")


class AnswerResponse(BaseModel):
    """Response after submitting an answer."""
    status: str = Field(description="One of 'paused', 'done', or 'error'.")
    paused_at: str = Field(description="'scope', 'advise', or '' when not paused.")
    pending_question: str = Field(description="The next clarifying question if paused, empty string otherwise.")
    map_output: str = Field(description="Final map output if done, empty string otherwise.")
    advice_explanation: str = Field(description="Advise explanation if reached, empty string otherwise.")
    advice_options: list[str] = Field(description="Advise options if reached, empty list otherwise.")
    advice_plan: str = Field(description="Advise plan if reached and not paused, empty string otherwise.")
    error: str = Field(description="Error message if status is 'error', empty string otherwise.")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.post("/briefs", response_model=BriefResponse)
def start_brief(req: BriefRequest):
    """Start a new research run."""
    import src.human as human
    result = human.start_run(req.brief)
    return BriefResponse(
        thread_id=result["thread_id"],
        status=result.get("status", "error"),
        paused_at=result.get("paused_at", ""),
        pending_question=result.get("question", ""),
        map_output=result.get("map_output", ""),
        advice_explanation=result.get("advice_explanation", ""),
        advice_options=result.get("advice_options", []),
        advice_plan=result.get("advice_plan", ""),
        error=result.get("error", ""),
    )


@app.get("/briefs/{thread_id}", response_model=StatusResponse)
def get_status(thread_id: str):
    """Get the current status of a research run."""
    import src.human as human
    result = human.get_status(thread_id)
    return StatusResponse(
        status=result.get("status", "not_found"),
        paused_at=result.get("paused_at", ""),
        pending_question=result.get("question", ""),
        map_output=result.get("map_output", ""),
        advice_explanation=result.get("advice_explanation", ""),
        advice_options=result.get("advice_options", []),
        advice_plan=result.get("advice_plan", ""),
        error=result.get("error", ""),
    )


@app.post("/briefs/{thread_id}/answer", response_model=AnswerResponse)
def submit_answer(thread_id: str, req: AnswerRequest):
    """Submit a human answer and resume the run."""
    import src.human as human
    result = human.submit_answer(thread_id, req.answer)
    return AnswerResponse(
        status=result.get("status", "error"),
        paused_at=result.get("paused_at", ""),
        pending_question=result.get("question", ""),
        map_output=result.get("map_output", ""),
        advice_explanation=result.get("advice_explanation", ""),
        advice_options=result.get("advice_options", []),
        advice_plan=result.get("advice_plan", ""),
        error=result.get("error", ""),
    )
