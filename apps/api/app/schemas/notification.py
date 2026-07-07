from __future__ import annotations

import uuid
from datetime import datetime
from typing import Dict, Optional

from pydantic import BaseModel, Field


class NotificationConfigCreate(BaseModel):
    name: str = Field(..., max_length=255)
    type: str
    enabled: bool = True
    config: Optional[Dict] = None


class NotificationConfigUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    enabled: Optional[bool] = None
    config: Optional[Dict] = None


class NotificationConfigResponse(BaseModel):
    id: uuid.UUID
    name: str
    type: str
    enabled: bool
    config: Optional[Dict] = None
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class NotificationResponse(BaseModel):
    id: uuid.UUID
    title: str
    message: str
    type: str
    priority: str
    read: bool
    config_id: Optional[uuid.UUID] = None
    user_id: Optional[uuid.UUID] = None
    created_at: datetime
    read_at: Optional[datetime] = None

    class Config:
        from_attributes = True
