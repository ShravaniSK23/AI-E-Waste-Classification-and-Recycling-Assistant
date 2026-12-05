import json
import logging
import time
from dataclasses import dataclass, field
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError

from app.config import Settings
from app.schemas.classification import IntegrationStatus
from app.services.llm_service import map_genai_error
from app.services.recycling_service import RecyclingService
from app.utils.errors import AppError, ServiceNotConfiguredError
from app.utils.image_validator import ValidatedImage

logger = logging.getLogger("ewaste_backend.vision")

SUPPORTED_CANONICAL_CATEGORIES: tuple[str, ...] = (
    "mobile_phone",
    "battery",
    "charger",
    "cable",
    "charger_cable",
    "earphones",
    "circuit_board",
    "laptop",
    "desktop_computer",
    "keyboard",
    "computer_mouse",
    "printer",
    "television",
    "monitor",
    "camera",
    "audio_video_player",
    "microwave_oven",
    "washing_machine",
    "other_electronic_appliance",
    "unknown_electronic",
    "non_electronic",
)

FORMAT_TO_MIME: dict[str, str] = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}

VISION_SYSTEM_INSTRUCTION = f"""You are a computer vision classifier for an Electronic Waste (e-waste) Classification and Recycling Assistant.

Analyze the uploaded image carefully and return a JSON object strictly matching the requested schema.

Rules:
1. Choose `canonical_category` strictly from: {', '.join(SUPPORTED_CANONICAL_CATEGORIES)}.
2. Set `is_electronic` to `false` and `canonical_category` to `"non_electronic"` if the primary subject is clearly NOT an electronic or electrical item (e.g., food, furniture, animals, clothing, paper, plants, household non-electronic clutter).
3. Distinguish visible evidence from assumptions:
   - An intact electronic device sitting on a desk does NOT prove it has been discarded.
   - Set `appears_discarded_or_damaged` to `"yes"` ONLY when visible damage, disassembly, exposed wiring/PCB, corrosion, swelling, or clear waste/scrap context is observable; `"no"` when it looks intact/in-use; `"unclear"` when uncertain.
4. If the image is blurry, heavily occluded, too dark, or contains multiple conflicting electronic items without one clear primary subject:
   - Set `is_uncertain` to `true`, explain why in `uncertainty_reason`, and populate `alternative_identification` if plausible alternatives exist.
   - Use `"unknown_electronic"` when the item is clearly electronic but its specific category cannot be determined reliably.
5. List observable or category-typical `potential_hazardous_components` (empty list `[]` for `non_electronic`).
6. Keep `identified_object`, `visible_condition`, and `identification_explanation` concise, factual, and grounded only in what is visible in the image."""


class VisionStructuredOutput(BaseModel):
    """Structured JSON schema returned by Gemini multimodal classification."""

    identified_object: str = Field(..., min_length=1, max_length=160)
    canonical_category: str = Field(..., min_length=1, max_length=80)
    is_electronic: bool
    appears_discarded_or_damaged: Literal["yes", "no", "unclear"]
    visible_condition: str = Field(..., min_length=1, max_length=400)
    alternative_identification: str | None = Field(default=None, max_length=200)
    potential_hazardous_components: list[str] = Field(default_factory=list)
    identification_explanation: str = Field(..., min_length=1, max_length=600)
    is_uncertain: bool
    uncertainty_reason: str | None = Field(default=None, max_length=400)


@dataclass(frozen=True)
class VisionClassificationResult:
    """Internal result produced by Gemini multimodal vision classification."""

    predicted_category: str
    is_confident: bool
    model_id: str
    inference_time_ms: float
    identified_object: str
    is_electronic: bool
    appears_discarded_or_damaged: str
    visible_condition: str
    alternative_identification: str | None = None
    hazardous_components: list[str] = field(default_factory=list)
    identification_explanation: str = ""
    uncertainty_notice: str | None = None
    uncertainty_method: str | None = None


class VisionClassifierService:
    """Service for Gemini multimodal e-waste image classification."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def is_configured(self) -> bool:
        """Return True when Gemini vision classification has valid configuration."""
        return self._settings.is_vision_configured

    def get_status(self) -> IntegrationStatus:
        """Report Gemini vision classifier readiness without exposing secrets."""
        provider = self._settings.llm_provider.strip().lower()
        if not provider or not self._settings.llm_api_key.strip():
            return IntegrationStatus(
                configured=False,
                status="not_configured",
                message="Gemini API credentials are not configured for vision classification.",
            )

        if provider != "gemini":
            return IntegrationStatus(
                configured=True,
                status="unsupported_provider",
                message=f"Unsupported provider '{self._settings.llm_provider}' for vision classification.",
            )

        model_name = self._settings.resolved_vision_model_name
        if not model_name:
            return IntegrationStatus(
                configured=True,
                status="model_missing",
                message="Neither VISION_MODEL_NAME nor LLM_MODEL_NAME is configured.",
            )

        return IntegrationStatus(
            configured=True,
            status="ready",
            message=f"Gemini multimodal vision classifier ready ({model_name}).",
        )

    def _create_client(self) -> Any:
        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise ServiceNotConfiguredError(
                message="Google GenAI SDK ('google-genai') is not installed.",
                error_code="vision_sdk_unavailable",
            ) from exc

        timeout_ms = max(1000, int(self._settings.vision_timeout_seconds * 1000))
        return genai.Client(
            api_key=self._settings.llm_api_key.strip(),
            http_options=types.HttpOptions(timeout=timeout_ms),
        )

    def classify(self, image: ValidatedImage) -> VisionClassificationResult:
        """Run Gemini multimodal classification on a validated image."""
        provider = self._settings.llm_provider.strip().lower()
        if not self._settings.llm_api_key.strip() or not provider:
            raise ServiceNotConfiguredError(
                message=(
                    "Gemini vision classifier is not configured. Configure "
                    "LLM_PROVIDER=gemini and LLM_API_KEY in backend .env."
                ),
                error_code="vision_not_configured",
            )

        if provider != "gemini":
            raise ServiceNotConfiguredError(
                message=f"Unsupported vision provider '{self._settings.llm_provider}'. Only 'gemini' is supported.",
                error_code="vision_provider_unsupported",
            )

        model_name = self._settings.resolved_vision_model_name
        if not model_name:
            raise ServiceNotConfiguredError(
                message="Vision model name is not configured (set VISION_MODEL_NAME or LLM_MODEL_NAME).",
                error_code="vision_model_not_configured",
            )

        mime_type = FORMAT_TO_MIME.get(image.metadata.format.upper(), "image/jpeg")

        from google.genai import types

        client = self._create_client()
        start = time.perf_counter()
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=[
                    types.Part.from_bytes(data=image.raw_bytes, mime_type=mime_type),
                    "Identify the primary object in this image for e-waste classification and return the structured JSON.",
                ],
                config=types.GenerateContentConfig(
                    system_instruction=VISION_SYSTEM_INSTRUCTION,
                    temperature=0.1,
                    response_mime_type="application/json",
                    response_schema=VisionStructuredOutput,
                ),
            )
        except Exception as exc:
            logger.warning("Gemini vision classification failed (%s)", type(exc).__name__)
            raise map_genai_error(
                exc, service_label="Gemini vision classifier", code_prefix="vision"
            ) from exc

        inference_time_ms = round((time.perf_counter() - start) * 1000.0, 2)

        parsed = getattr(response, "parsed", None)
        structured: VisionStructuredOutput | None = None
        if isinstance(parsed, VisionStructuredOutput):
            structured = parsed
        else:
            raw_text = (getattr(response, "text", None) or "").strip()
            if not raw_text:
                raise AppError(
                    message="Gemini vision classifier returned an empty response.",
                    status_code=502,
                    error_code="vision_malformed_response",
                )
            try:
                structured = VisionStructuredOutput.model_validate(json.loads(raw_text))
            except (json.JSONDecodeError, ValidationError) as exc:
                raise AppError(
                    message="Gemini vision classifier returned a malformed structured payload.",
                    status_code=502,
                    error_code="vision_malformed_response",
                ) from exc

        recycling_svc = RecyclingService(self._settings)
        if not structured.is_electronic:
            canonical_category = "non_electronic"
        else:
            resolved = recycling_svc.resolve_category(structured.canonical_category)
            if resolved is not None:
                canonical_category = resolved
            else:
                canonical_category = "unknown_electronic"

        is_uncertain = bool(structured.is_uncertain) or canonical_category == "unknown_electronic"
        is_confident = not is_uncertain

        uncertainty_notice: str | None = None
        uncertainty_method: str | None = None
        if is_uncertain:
            uncertainty_method = "vision_structured_uncertainty"
            uncertainty_notice = (
                (structured.uncertainty_reason or "").strip()
                or "The uploaded image appears ambiguous, blurry, or contains multiple items. Please upload a clearer photo of a single item."
            )
        elif canonical_category == "non_electronic":
            uncertainty_method = "vision_non_electronic"

        hazardous_components = [
            item.strip()
            for item in structured.potential_hazardous_components
            if isinstance(item, str) and item.strip()
        ]

        return VisionClassificationResult(
            predicted_category=canonical_category,
            is_confident=is_confident,
            model_id=model_name,
            inference_time_ms=inference_time_ms,
            identified_object=structured.identified_object.strip(),
            is_electronic=structured.is_electronic,
            appears_discarded_or_damaged=structured.appears_discarded_or_damaged,
            visible_condition=structured.visible_condition.strip(),
            alternative_identification=(
                structured.alternative_identification.strip()
                if structured.alternative_identification
                and structured.alternative_identification.strip()
                else None
            ),
            hazardous_components=hazardous_components,
            identification_explanation=structured.identification_explanation.strip(),
            uncertainty_notice=uncertainty_notice,
            uncertainty_method=uncertainty_method,
        )

