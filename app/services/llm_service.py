from app.config import Settings
from app.schemas.classification import IntegrationStatus
from app.schemas.recycling import AssistantRequest, AssistantResponse
from app.utils.errors import ServiceNotConfiguredError


class LLMService:
    """Service interface for the future optional LLM recycling assistant.

    Kept completely independent from the CNN classifier. At this stage, no LLM
    provider SDK is initialized, no external calls are made, and no simulated
    answers are generated.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def is_configured(self) -> bool:
        """Return True only when optional LLM settings are populated."""
        return self._settings.is_llm_configured

    def get_status(self) -> IntegrationStatus:
        """Report LLM integration readiness without exposing secrets."""
        if self.is_configured():
            return IntegrationStatus(
                configured=True,
                status="configured_awaiting_integration",
                message=(
                    "LLM settings are populated, but external provider calls are "
                    "not yet integrated into this backend."
                ),
            )
        return IntegrationStatus(
            configured=False,
            status="not_configured",
            message="Optional LLM assistant is not configured.",
        )

    def ask(self, request: AssistantRequest) -> AssistantResponse:
        """Handle an assistant query using predicted category and recycling context.

        Future integration point:
        - Call the configured LLM provider using `request.question`,
          `request.predicted_category`, and `request.recycling_context`.
        - Never let LLM output overwrite a valid CNN classification result.
        """
        if not self.is_configured():
            raise ServiceNotConfiguredError(
                message=(
                    "LLM assistant is not configured. Configure an LLM provider "
                    "to enable assistant responses."
                ),
                error_code="llm_not_configured",
            )

        raise ServiceNotConfiguredError(
            message=(
                "LLM configuration detected, but external LLM provider client is "
                "not integrated yet."
            ),
            error_code="llm_not_integrated",
        )

