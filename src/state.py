from typing import Annotated, TypedDict
import operator
from pydantic import BaseModel, Field


class Plan(BaseModel):
    """Scope stage output: interpretation of the brief, sub-questions, and whether human input is needed."""

    interpretation: str = Field(
        description="One sentence including the assumption made, if anything was unclear."
    )
    sub_questions: list[str] = Field(
        description="2-3 questions, each answerable by one web search, covering different angles."
    )
    needs_human: bool = Field(
        description=(
            "TRUE only if the missing fact is private to the requester (their constraint, "
            "their priority, their situation) — never true for something searchable."
        )
    )
    question: str = Field(
        description=(
            "Single question, one sentence, naming the exact choice to settle. "
            "Empty string when needs_human is False."
        )
    )


class Claim(BaseModel):
    """Extract stage output: a single sourced claim pulled from search results."""

    text: str = Field(description="The claim itself, in your own words.")
    source_title: str = Field(description="Title of the source document.")
    source_url: str = Field(description="URL of the source document.")
    quote: str = Field(
        description="Short supporting snippet from the source, verbatim, under ~25 words."
    )
    confidence: str = Field(
        description=(
            "One of 'strong', 'suggestive', 'contested', or 'thin'. "
            "strong = multiple sources agree; suggestive = implied but not explicit; "
            "contested = sources disagree; thin = single source or weak corroboration."
        )
    )


class ClaimList(BaseModel):
    """One or more claims extracted from search results for a single sub-question."""

    claims: list[Claim] = Field(
        description="One or more claims. Can be empty if the results didn't answer anything."
    )


class MapCritique(BaseModel):
    """Critic pass output: checks whether the Map draft miscategorized any claims."""

    needs_revision: bool = Field(
        description="True only if a genuine miscategorization was found."
    )
    issues: str = Field(
        description="Description of what's wrong and which claims are involved. Empty string if needs_revision is False."
    )


class ResearchTask(TypedDict):
    """A single sub-question dispatched to the researcher node."""

    index: int
    question: str
    brief: str
    interpretation: str
    clarifications: list[dict]


class ResearchState(TypedDict, total=False):
    """Top-level graph state flowing through Scope → Find → Extract → Map."""

    brief: str
    interpretation: str
    sub_questions: list[str]
    needs_human: bool
    question: str
    claims: Annotated[list[dict], operator.add]
    clarifications: Annotated[list[dict], operator.add]
    map_output: str
