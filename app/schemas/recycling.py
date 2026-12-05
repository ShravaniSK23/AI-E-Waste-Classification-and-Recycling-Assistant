from typing import Any, Literal

from pydantic import BaseModel, Field


class RecyclingGuidanceResponse(BaseModel):
    """Structured recycling guidance for an e-waste category."""

    category: str
    description: str
    recyclability: str | None = None
    recoverable_materials: list[str] = Field(default_factory=list)
    recycling_recommendation: str
    disposal_guidance: str
    safety_precautions: str
    hazardous_materials: str | None = None
    environmental_impact: str | None = None
    repair_and_refurbishment: str | None = None
    is_illustrative: bool = True
    disclaimer: str


class ConversationMessage(BaseModel):
    """Single prior message in an assistant conversation."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class AssistantRequest(BaseModel):
    """Request payload for the Gemini recycling assistant endpoint."""

    question: str = Field(..., min_length=1, max_length=1000)
    predicted_category: str | None = Field(default=None, max_length=120)
    recycling_context: dict[str, Any] | str | None = None
    conversation_history: list[ConversationMessage] = Field(
        default_factory=list, max_length=20
    )


class AssistantResponse(BaseModel):
    """Response payload structure for the Gemini recycling assistant."""

    answer: str
    predicted_category: str | None = None
    provider: str | None = None
    model: str | None = None
    note: str | None = None
