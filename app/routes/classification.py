from fastapi import APIRouter, Depends, File, UploadFile

from app.config import Settings, get_settings
from app.schemas.classification import ClassificationResponse
from app.services.classifier_service import ClassifierService
from app.services.recycling_service import RecyclingService
from app.services.vision_classifier_service import VisionClassifierService
from app.utils.errors import CategoryNotFoundError, ServiceNotConfiguredError
from app.utils.image_validator import validate_uploaded_image

router = APIRouter(tags=["Classification"])


@router.post("/classify", response_model=ClassificationResponse)
async def classify_ewaste_image(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> ClassificationResponse:
    """Validate an uploaded image and classify it via the active mode (vision or cnn)."""
    validated_image = await validate_uploaded_image(file=file, settings=settings)
    mode = settings.classification_mode.strip().lower()

    if mode == "vision":
        vision_prediction = VisionClassifierService(settings).classify(validated_image)

        recycling_guidance = None
        if vision_prediction.is_confident and vision_prediction.is_electronic:
            try:
                recycling_guidance = RecyclingService(settings).get_guidance(
                    vision_prediction.predicted_category
                )
            except CategoryNotFoundError:
                recycling_guidance = None

        return ClassificationResponse(
            classification_mode="vision",
            predicted_category=vision_prediction.predicted_category,
            confidence=None,
            is_confident=vision_prediction.is_confident,
            confidence_threshold=None,
            uncertainty_notice=vision_prediction.uncertainty_notice,
            uncertainty_method=vision_prediction.uncertainty_method,
            model_id=vision_prediction.model_id,
            inference_time_ms=vision_prediction.inference_time_ms,
            top_predictions=[],
            identified_object=vision_prediction.identified_object,
            is_electronic=vision_prediction.is_electronic,
            appears_discarded_or_damaged=vision_prediction.appears_discarded_or_damaged,
            visible_condition=vision_prediction.visible_condition,
            alternative_identification=vision_prediction.alternative_identification,
            hazardous_components=vision_prediction.hazardous_components,
            identification_explanation=vision_prediction.identification_explanation,
            image=validated_image.metadata,
            recycling_guidance=recycling_guidance,
            llm_explanation=None,
        )

    if mode == "cnn":
        prediction = ClassifierService(settings).classify(validated_image)

        recycling_guidance = None
        if prediction.is_confident:
            try:
                recycling_guidance = RecyclingService(settings).get_guidance(
                    prediction.predicted_category
                )
            except CategoryNotFoundError:
                recycling_guidance = None

        return ClassificationResponse(
            classification_mode="cnn",
            predicted_category=prediction.predicted_category,
            confidence=prediction.confidence,
            is_confident=prediction.is_confident,
            confidence_threshold=prediction.confidence_threshold,
            uncertainty_notice=prediction.uncertainty_notice,
            uncertainty_method=prediction.uncertainty_method,
            model_id=prediction.model_id,
            inference_time_ms=prediction.inference_time_ms,
            top_predictions=prediction.top_predictions,
            image=validated_image.metadata,
            recycling_guidance=recycling_guidance,
            llm_explanation=None,
        )

    raise ServiceNotConfiguredError(
        message=(
            f"Unsupported CLASSIFICATION_MODE '{settings.classification_mode}'. "
            "Supported modes: 'vision', 'cnn'."
        ),
        error_code="invalid_classification_mode",
    )
