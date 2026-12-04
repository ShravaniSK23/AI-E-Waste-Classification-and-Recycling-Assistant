from fastapi import APIRouter, Depends, File, UploadFile

from app.config import Settings, get_settings
from app.schemas.classification import ClassificationResponse
from app.services.classifier_service import ClassifierService
from app.services.recycling_service import RecyclingService
from app.utils.errors import CategoryNotFoundError
from app.utils.image_validator import validate_uploaded_image

router = APIRouter(tags=["Classification"])


@router.post("/classify", response_model=ClassificationResponse)
async def classify_ewaste_image(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> ClassificationResponse:
    """Validate an uploaded e-waste image, run pretrained inference, and attach guidance."""
    validated_image = await validate_uploaded_image(file=file, settings=settings)

    classifier_service = ClassifierService(settings)
    prediction = classifier_service.classify(validated_image)

    recycling_guidance = None
    if prediction.is_confident:
        try:
            recycling_guidance = RecyclingService(settings).get_guidance(
                prediction.predicted_category
            )
        except CategoryNotFoundError:
            recycling_guidance = None

    return ClassificationResponse(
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
