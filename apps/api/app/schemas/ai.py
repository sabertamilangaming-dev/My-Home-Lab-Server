from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    title: str = Field(..., max_length=255)
    summary: Optional[str] = None
    model: str = "gpt-4"
    system_prompt: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 4096
    metadata: Optional[Dict[str, Any]] = None


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    model: Optional[str] = None
    system_prompt: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    status: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class MessageCreate(BaseModel):
    role: str = "user"
    content: str
    tokens: Optional[int] = None
    metadata: Optional[Dict[str, Any]] = None


class MessageResponse(BaseModel):
    id: uuid.UUID
    role: str
    content: str
    tokens: Optional[int] = None
    metadata: Optional[Dict[str, Any]] = None
    conversation_id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: uuid.UUID
    title: str
    summary: Optional[str] = None
    model: str
    system_prompt: Optional[str] = None
    temperature: float
    max_tokens: int
    status: str
    metadata: Optional[Dict[str, Any]] = None
    user_id: uuid.UUID
    messages: List[MessageResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[uuid.UUID] = None
    model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    stream: bool = False


class ChatResponse(BaseModel):
    conversation_id: uuid.UUID
    message: MessageResponse
    usage: Optional[Dict[str, int]] = None
