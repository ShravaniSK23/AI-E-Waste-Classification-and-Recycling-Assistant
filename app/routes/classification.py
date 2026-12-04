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
    """Validate an uploaded e-waste image and invoke the CNN classifier.

    Returns HTTP 503 when the CNN classifier is not yet configured.
    """
    validated_image = await validate_uploaded_image(file=file, settings=settings)

    classifier_service = ClassifierService(settings)
    prediction = classifier_service.classify(validated_image)

    # Future flow after CNN integration: retrieve matching recycling guidance
    # without failing classification if a predicted label has no entry yet.
    recycling_guidance = None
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
        image=validated_image.metadata,
        recycling_guidance=recycling_guidance,
        llm_explanation=None,
    )

