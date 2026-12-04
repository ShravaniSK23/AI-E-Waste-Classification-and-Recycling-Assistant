from dataclasses import dataclass

from app.config import Settings
from app.schemas.classification import IntegrationStatus
from app.utils.errors import ServiceNotConfiguredError
from app.utils.image_validator import ValidatedImage


@dataclass(frozen=True)
class ClassificationResult:
    """Internal prediction result produced by a configured CNN classifier."""

    predicted_category: str
    confidence: float
    is_confident: bool
    confidence_threshold: float
    uncertainty_notice: str | None = None


class ClassifierService:
    """Service interface for the future CNN e-waste image classifier.

    Kept completely independent from the LLM service and recycling knowledge base.
    At this stage, no ML framework is initialized and no predictions are faked.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def is_configured(self) -> bool:
        """Return True only when the CNN model settings are configured."""
        return self._settings.is_cnn_configured

    def get_status(self) -> IntegrationStatus:
        """Report CNN integration readiness without loading any model weights."""
        if self.is_configured():
            return IntegrationStatus(
                configured=True,
                status="configured_awaiting_integration",
                message=(
                    "CNN settings are populated, but model inference is not yet "
                    "integrated into this backend."
                ),
            )
        return IntegrationStatus(
            configured=False,
            status="not_configured",
            message="CNN classification model is not configured.",
        )

    def classify(self, image: ValidatedImage) -> ClassificationResult:
        """Run e-waste classification on a validated image.

        Future integration point:
        1. Lazily load the trained MobileNetV2 model from `settings.cnn_model_path`.
        2. Preprocess `image.raw_bytes` consistently with the Colab training pipeline.
        3. Run inference to obtain predicted class label and confidence score.
        4. Compare confidence against `settings.cnn_confidence_threshold` and set
           `is_confident` / `uncertainty_notice` if uncertain.
        """
        if not self.is_configured():
            raise ServiceNotConfiguredError(
                message=(
                    "Image classifier is not configured. Please train and connect "
                    "the CNN model before requesting predictions."
                ),
                error_code="classifier_not_configured",
            )

        raise ServiceNotConfiguredError(
            message=(
                "CNN model configuration detected, but model inference runtime is "
                "not integrated yet."
            ),
            error_code="classifier_not_integrated",
        )

