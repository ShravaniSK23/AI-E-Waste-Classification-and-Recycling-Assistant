from typing import Any

from pydantic import BaseModel, Field

from app.schemas.recycling import RecyclingGuidanceResponse


class ErrorResponse(BaseModel):
    """Consistent error payload returned across API endpoints."""

    error: str
    message: str
    details: dict[str, Any] | None = None


class IntegrationStatus(BaseModel):
    """Availability status of an external or model integration."""

    configured: bool
    status: str
    message: str


class HealthResponse(BaseModel):
    """Health check response summarizing backend and integration readiness."""

    status: str
    app_name: str
    version: str
    integrations: dict[str, IntegrationStatus]


class ImageMetadata(BaseModel):
    """Validated metadata for an uploaded image (no raw bytes)."""

    filename: str | None = None
    content_type: str | None = None
    format: str
    width: int
    height: int
    size_bytes: int


class PredictionCandidate(BaseModel):
    """Single class prediction candidate with probability score."""

    category: str
    confidence: float


class ClassificationResponse(BaseModel):
    """Prediction response structure combining CNN output and recycling guidance."""

    predicted_category: str
    confidence: float
    is_confident: bool
    confidence_threshold: float
    uncertainty_notice: str | None = None
    uncertainty_method: str | None = None
    model_id: str | None = None
    inference_time_ms: float | None = None
    top_predictions: list[PredictionCandidate] = Field(default_factory=list)
    image: ImageMetadata
    recycling_guidance: RecyclingGuidanceResponse | None = None
    llm_explanation: str | None = None
