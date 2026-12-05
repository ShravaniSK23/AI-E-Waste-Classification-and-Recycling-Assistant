from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.classification import HealthResponse
from app.services.classifier_service import ClassifierService
from app.services.llm_service import LLMService
from app.services.vision_classifier_service import VisionClassifierService

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Check backend health and report Vision, CNN, and LLM readiness."""
    vision_service = VisionClassifierService(settings)
    classifier_service = ClassifierService(settings)
    llm_service = LLMService(settings)

    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        classification_mode=settings.classification_mode,
        integrations={
            "vision": vision_service.get_status(),
            "cnn": classifier_service.get_status(),
            "llm": llm_service.get_status(),
        },
    )
