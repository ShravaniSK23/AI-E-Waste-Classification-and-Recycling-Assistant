from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.recycling import RecyclingGuidanceResponse
from app.services.recycling_service import RecyclingService

router = APIRouter(tags=["Recycling"])


@router.get("/recycling/{category}", response_model=RecyclingGuidanceResponse)
def get_recycling_guidance(
    category: str,
    settings: Settings = Depends(get_settings),
) -> RecyclingGuidanceResponse:
    """Retrieve illustrative recycling and disposal guidance for a category."""
    recycling_service = RecyclingService(settings)
    return recycling_service.get_guidance(category)

