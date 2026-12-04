from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.schemas.recycling import AssistantRequest, AssistantResponse
from app.services.llm_service import LLMService

router = APIRouter(tags=["Assistant"])


@router.post("/assistant", response_model=AssistantResponse)
def ask_recycling_assistant(
    payload: AssistantRequest,
    settings: Settings = Depends(get_settings),
) -> AssistantResponse:
    """Submit a recycling question to the optional LLM assistant.

    Returns HTTP 503 when the LLM assistant is not yet configured.
    """
    llm_service = LLMService(settings)
    return llm_service.ask(payload)

