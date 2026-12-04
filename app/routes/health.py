from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.classification import HealthResponse
from app.services.classifier_service import ClassifierService
from app.services.llm_service import LLMService

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Check backend health and report CNN/LLM configuration readiness."""
    classifier_service = ClassifierService(settings)
    llm_service = LLMService(settings)

    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        integrations={
            "cnn": classifier_service.get_status(),
            "llm": llm_service.get_status(),
        },
    )

