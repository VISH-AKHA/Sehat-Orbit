from fastapi import APIRouter
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.services.assistant_service import handle_assistant_chat

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
def assistant_chat(payload: AssistantChatRequest) -> AssistantChatResponse:
    return handle_assistant_chat(payload)
