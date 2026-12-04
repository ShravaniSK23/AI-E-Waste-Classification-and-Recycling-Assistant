from typing import Any

from pydantic import BaseModel, Field


class RecyclingGuidanceResponse(BaseModel):
    """Structured recycling guidance for an e-waste category."""

    category: str
    description: str
    recyclability: str | None = None
    recycling_recommendation: str
    disposal_guidance: str
    safety_precautions: str
    hazardous_materials: str | None = None
    environmental_impact: str | None = None
    is_illustrative: bool = True
    disclaimer: str


class AssistantRequest(BaseModel):
    """Request payload for the future optional LLM assistant endpoint."""

    question: str = Field(..., min_length=1, max_length=1000)
    predicted_category: str | None = Field(default=None, max_length=120)
    recycling_context: dict[str, Any] | str | None = None


class AssistantResponse(BaseModel):
    """Response payload structure for future LLM assistant integration."""

    answer: str
    predicted_category: str | None = None
    provider: str | None = None
    model: str | None = None
    note: str | None = None
