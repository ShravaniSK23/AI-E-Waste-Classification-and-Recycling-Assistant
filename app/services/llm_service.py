import logging
from typing import Any

from app.config import Settings
from app.schemas.classification import IntegrationStatus
from app.schemas.recycling import (
    AssistantRequest,
    AssistantResponse,
    RecyclingGuidanceResponse,
)
from app.services.recycling_service import RecyclingService
from app.utils.errors import AppError, CategoryNotFoundError, ServiceNotConfiguredError

logger = logging.getLogger("ewaste_backend.llm")

SYSTEM_INSTRUCTION = """You are the EcoSort AI Recycling Assistant, a safety-first electronic waste disposal and recycling advisor.

Follow these strict rules:
1. Ground your recycling, disposal, and safety advice in the authoritative Backend Recycling Knowledge Base entry when provided, aligned with India's Central Pollution Control Board (CPCB) E-Waste (Management) Rules, 2022 and Extended Producer Responsibility (EPR) take-back channels.
2. You receive classification metadata and knowledge-base context—NOT the original uploaded image bytes. Never claim you personally looked at or inspected the photograph.
3. If classification context is missing or empty and the user asks about "the photo I uploaded", "this item", or "that device", politely ask them to clarify which electronic item they are asking about (or upload/scan an image first) rather than guessing.
4. If the classification indicates low confidence or uncertainty (`is_confident: false`), advise verifying the physical item before acting on disposal instructions.
5. If the item is classified as `non_electronic`, clearly state that it is not electronic waste and do not recommend e-waste recycling bins.
6. Never provide dangerous DIY instructions (such as puncturing/prying swollen lithium batteries, opening microwave ovens or CRT displays, or acid-leaching circuit boards).
7. Never invent specific local recycling centre addresses, phone numbers, or fabricated statistics. Keep responses clear, concise, and practical."""


def _is_timeout_exception(exc: Exception) -> bool:
    name = type(exc).__name__.lower()
    msg = str(exc).lower()
    return (
        isinstance(exc, TimeoutError)
        or "timeout" in name
        or "timed out" in msg
        or "deadline_exceeded" in msg
    )


def map_genai_error(exc: Exception, *, service_label: str, code_prefix: str) -> AppError:
    """Convert Google GenAI SDK / transport exceptions to safe structured AppErrors."""
    if _is_timeout_exception(exc):
        return AppError(
            message=f"{service_label} request timed out. Please try again.",
            status_code=504,
            error_code=f"{code_prefix}_timeout",
        )

    status_code = getattr(exc, "code", None)
    status_text = str(getattr(exc, "status", "") or "").upper()
    msg_lower = str(getattr(exc, "message", "") or str(exc)).lower()

    if status_code in (401, 403) or status_text in {"UNAUTHENTICATED", "PERMISSION_DENIED"} or "api key" in msg_lower:
        return AppError(
            message=f"{service_label} authentication failed. Verify the configured Gemini API key.",
            status_code=502,
            error_code=f"{code_prefix}_auth_error",
        )

    if status_code == 404 or status_text == "NOT_FOUND" or ("model" in msg_lower and "not found" in msg_lower):
        return AppError(
            message=f"Configured Gemini model is unavailable or unsupported for {service_label}.",
            status_code=502,
            error_code=f"{code_prefix}_invalid_model",
        )

    if status_code == 429 or status_text == "RESOURCE_EXHAUSTED" or "quota" in msg_lower or "rate limit" in msg_lower:
        return AppError(
            message=f"{service_label} rate limit or quota exceeded. Please wait briefly and try again.",
            status_code=429,
            error_code=f"{code_prefix}_rate_limited",
        )

    if status_code in (408, 504) or status_text == "DEADLINE_EXCEEDED":
        return AppError(
            message=f"{service_label} request timed out. Please try again.",
            status_code=504,
            error_code=f"{code_prefix}_timeout",
        )

    if status_code in (500, 502, 503) or status_text in {"INTERNAL", "UNAVAILABLE"}:
        return AppError(
            message=f"{service_label} provider is temporarily unavailable. Please try again.",
            status_code=503,
            error_code=f"{code_prefix}_provider_unavailable",
        )

    return AppError(
        message=f"{service_label} request could not be completed by the external provider.",
        status_code=503,
        error_code=f"{code_prefix}_provider_unavailable",
    )


def _extract_category_hint(request: AssistantRequest) -> str | None:
    if request.predicted_category and request.predicted_category.strip():
        return request.predicted_category.strip()
    if isinstance(request.recycling_context, dict):
        for key in ("predicted_category", "category"):
            val = request.recycling_context.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
        nested = request.recycling_context.get("recycling_context")
        if isinstance(nested, dict):
            cat = nested.get("category")
            if isinstance(cat, str) and cat.strip():
                return cat.strip()
    return None


def _build_grounding_prompt_block(
    request: AssistantRequest,
    kb_guidance: RecyclingGuidanceResponse | None,
) -> str:
    sections: list[str] = []

    meta_lines: list[str] = []
    if request.predicted_category:
        meta_lines.append(f"- Predicted Category: {request.predicted_category}")

    if isinstance(request.recycling_context, dict):
        ctx = request.recycling_context
        for field_key, label in (
            ("identified_object", "Identified Object"),
            ("classification_mode", "Classification Mode"),
            ("is_electronic", "Is Electronic"),
            ("appears_discarded_or_damaged", "Appears Discarded or Damaged"),
            ("visible_condition", "Visible Condition"),
            ("alternative_identification", "Alternative Identification"),
            ("is_confident", "Is Confident"),
            ("uncertainty_notice", "Uncertainty Notice"),
        ):
            if ctx.get(field_key) is not None and ctx.get(field_key) != "":
                meta_lines.append(f"- {label}: {ctx[field_key]}")
        haz = ctx.get("hazardous_components")
        if isinstance(haz, list) and haz:
            meta_lines.append(f"- Observed Hazardous Components: {', '.join(str(x) for x in haz)}")

    if meta_lines:
        sections.append("Active Scan Metadata (text metadata only, no image pixels):\n" + "\n".join(meta_lines))

    if kb_guidance is not None:
        materials = ", ".join(kb_guidance.recoverable_materials) if kb_guidance.recoverable_materials else "N/A"
        kb_lines = [
            f"- Canonical Category: {kb_guidance.category}",
            f"- Description: {kb_guidance.description}",
            f"- Recyclability: {kb_guidance.recyclability or 'N/A'}",
            f"- Recoverable Materials: {materials}",
            f"- Recycling Recommendation: {kb_guidance.recycling_recommendation}",
            f"- Disposal Guidance: {kb_guidance.disposal_guidance}",
            f"- Safety Precautions: {kb_guidance.safety_precautions}",
            f"- Hazardous Materials: {kb_guidance.hazardous_materials or 'N/A'}",
            f"- Environmental Impact: {kb_guidance.environmental_impact or 'N/A'}",
            f"- Repair & Refurbishment: {kb_guidance.repair_and_refurbishment or 'N/A'}",
            f"- Disclaimer: {kb_guidance.disclaimer}",
        ]
        sections.append("Authoritative Backend Recycling Knowledge Base:\n" + "\n".join(kb_lines))

    if not sections:
        sections.append(
            "No active scan classification metadata or category context was provided for this turn."
        )

    return "\n\n".join(sections)


class LLMService:
    """Service for the Gemini-powered recycling and e-waste safety assistant."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def is_configured(self) -> bool:
        """Return True when LLM settings are enabled and credentials are present."""
        return self._settings.is_llm_configured

    def get_status(self) -> IntegrationStatus:
        """Report LLM integration readiness without exposing secrets."""
        if not self._settings.llm_enabled:
            return IntegrationStatus(
                configured=False,
                status="not_configured",
                message="Optional LLM assistant is disabled.",
            )

        provider = self._settings.llm_provider.strip().lower()
        if not provider or not self._settings.llm_api_key.strip():
            return IntegrationStatus(
                configured=False,
                status="not_configured",
                message="LLM provider or API key is not configured.",
            )

        if provider != "gemini":
            return IntegrationStatus(
                configured=True,
                status="unsupported_provider",
                message=f"Unsupported LLM provider '{self._settings.llm_provider}'. Only 'gemini' is supported.",
            )

        if not self._settings.llm_model_name.strip():
            return IntegrationStatus(
                configured=True,
                status="model_missing",
                message="LLM_MODEL_NAME is not configured.",
            )

        return IntegrationStatus(
            configured=True,
            status="ready",
            message=f"Gemini assistant ready ({self._settings.llm_model_name.strip()}).",
        )

    def _create_client(self) -> Any:
        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise ServiceNotConfiguredError(
                message="Google GenAI SDK ('google-genai') is not installed.",
                error_code="llm_sdk_unavailable",
            ) from exc

        timeout_ms = max(1000, int(self._settings.llm_timeout_seconds * 1000))
        return genai.Client(
            api_key=self._settings.llm_api_key.strip(),
            http_options=types.HttpOptions(timeout=timeout_ms),
        )

    def _lookup_authoritative_guidance(
        self, request: AssistantRequest
    ) -> tuple[str | None, RecyclingGuidanceResponse | None]:
        category_hint = _extract_category_hint(request)
        if not category_hint:
            return None, None

        recycling_svc = RecyclingService(self._settings)
        try:
            guidance = recycling_svc.get_guidance(category_hint)
            return guidance.category, guidance
        except CategoryNotFoundError:
            return category_hint, None

    def ask(self, request: AssistantRequest) -> AssistantResponse:
        """Generate a context-aware recycling response via Gemini."""
        if not self._settings.llm_enabled:
            raise ServiceNotConfiguredError(
                message="LLM assistant is not enabled. Enable LLM_ENABLED=true and configure Gemini settings.",
                error_code="llm_not_configured",
            )

        provider = self._settings.llm_provider.strip().lower()
        if not provider or not self._settings.llm_api_key.strip():
            raise ServiceNotConfiguredError(
                message="LLM provider or API key is missing in backend configuration.",
                error_code="llm_not_configured",
            )

        if provider != "gemini":
            raise ServiceNotConfiguredError(
                message=f"Unsupported LLM provider '{self._settings.llm_provider}'. Configure LLM_PROVIDER=gemini.",
                error_code="llm_provider_unsupported",
            )

        model_name = self._settings.llm_model_name.strip()
        if not model_name:
            raise ServiceNotConfiguredError(
                message="LLM_MODEL_NAME is empty. Configure a supported Gemini model.",
                error_code="llm_model_not_configured",
            )

        resolved_category, kb_guidance = self._lookup_authoritative_guidance(request)
        grounding_block = _build_grounding_prompt_block(request, kb_guidance)

        from google.genai import types

        contents: list[types.Content] = []
        for turn in request.conversation_history:
            gemini_role = "model" if turn.role == "assistant" else "user"
            contents.append(
                types.Content(
                    role=gemini_role,
                    parts=[types.Part.from_text(text=turn.content)],
                )
            )

        user_prompt = (
            f"{grounding_block}\n\n"
            f"User Question:\n{request.question.strip()}"
        )
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_prompt)],
            )
        )

        client = self._create_client()
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )
        except Exception as exc:
            logger.warning("Gemini assistant call failed (%s)", type(exc).__name__)
            raise map_genai_error(
                exc, service_label="Gemini assistant", code_prefix="llm"
            ) from exc

        answer_text = (getattr(response, "text", None) or "").strip()
        if not answer_text:
            raise AppError(
                message="Gemini assistant returned an empty response.",
                status_code=502,
                error_code="llm_malformed_response",
            )

        note = (
            f"Grounded in backend knowledge base ({kb_guidance.category})."
            if kb_guidance is not None
            else "Advisory response generated without a matched knowledge-base entry; verify critical safety steps locally."
        )

        return AssistantResponse(
            answer=answer_text,
            predicted_category=resolved_category,
            provider="gemini",
            model=model_name,
            note=note,
        )
