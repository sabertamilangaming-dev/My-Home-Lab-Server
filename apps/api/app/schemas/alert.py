from __future__ import annotations

import uuid
from datetime import datetime
from typing import Dict, Optional

from pydantic import BaseModel, Field


class AlertRuleCreate(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    type: str
    metric: str
    operator: str
    threshold: float
    duration: int = 0
    severity: str = "warning"
    enabled: bool = True
    cooldown: int = 300
    labels: Optional[Dict[str, str]] = None
    annotations: Optional[Dict[str, str]] = None


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    type: Optional[str] = None
    metric: Optional[str] = None
    operator: Optional[str] = None
    threshold: Optional[float] = None
    duration: Optional[int] = None
    severity: Optional[str] = None
    enabled: Optional[bool] = None
    cooldown: Optional[int] = None
    labels: Optional[Dict[str, str]] = None
    annotations: Optional[Dict[str, str]] = None


class AlertRuleResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    type: str
    metric: str
    operator: str
    threshold: float
    duration: int
    severity: str
    enabled: bool
    cooldown: int
    labels: Dict[str, str] = {}
    annotations: Dict[str, str] = {}
    user_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AlertResponse(BaseModel):
    id: uuid.UUID
    rule_id: uuid.UUID
    severity: str
    status: str
    message: str
    value: Optional[float] = None
    labels: Dict[str, str] = {}
    annotations: Dict[str, str] = {}
    acknowledged_by: Optional[uuid.UUID] = None
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AlertAcknowledge(BaseModel):
    acknowledge: bool = True
