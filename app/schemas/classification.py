from typing import Any

from pydantic import BaseModel, Field

from app.schemas.recycling import RecyclingGuidanceResponse


class ErrorResponse(BaseModel):
    """Consistent error payload returned across API endpoints."""

    error: str
    message: str
    details: dict[str, Any] | None = None


class IntegrationStatus(BaseModel):
    """Availability status of an external or local model integration."""

    configured: bool
    status: str
    message: str


class HealthResponse(BaseModel):
    """Health check response summarizing backend and integration readiness."""

    status: str
    app_name: str
    version: str
    classification_mode: str = "vision"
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
    """Prediction response structure supporting both Vision and experimental CNN modes."""

    classification_mode: str = "vision"
    predicted_category: str
    confidence: float | None = None
    is_confident: bool
    confidence_threshold: float | None = None
    uncertainty_notice: str | None = None
    uncertainty_method: str | None = None
    model_id: str | None = None
    inference_time_ms: float | None = None
    top_predictions: list[PredictionCandidate] = Field(default_factory=list)
    identified_object: str | None = None
    is_electronic: bool | None = None
    appears_discarded_or_damaged: str | None = None
    visible_condition: str | None = None
    alternative_identification: str | None = None
    hazardous_components: list[str] = Field(default_factory=list)
    identification_explanation: str | None = None
    image: ImageMetadata
    recycling_guidance: RecyclingGuidanceResponse | None = None
    llm_explanation: str | None = None
