from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class DashboardWidgetCreate(BaseModel):
    type: str
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    position: Dict[str, Any]
    size: Dict[str, Any]
    config: Optional[Dict[str, Any]] = None
    chart_type: Optional[str] = None
    data_source: Optional[str] = None
    refresh_interval: int = 30
    is_visible: bool = True
    is_locked: bool = False


class DashboardWidgetUpdate(BaseModel):
    type: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    position: Optional[Dict[str, Any]] = None
    size: Optional[Dict[str, Any]] = None
    config: Optional[Dict[str, Any]] = None
    chart_type: Optional[str] = None
    data_source: Optional[str] = None
    refresh_interval: Optional[int] = None
    is_visible: Optional[bool] = None
    is_locked: Optional[bool] = None


class DashboardWidgetResponse(BaseModel):
    id: uuid.UUID
    type: str
    title: str
    description: Optional[str] = None
    position: Dict[str, Any]
    size: Dict[str, Any]
    config: Optional[Dict[str, Any]] = None
    chart_type: Optional[str] = None
    data_source: Optional[str] = None
    refresh_interval: int
    is_visible: bool
    is_locked: bool
    dashboard_id: uuid.UUID

    class Config:
        from_attributes = True


class DashboardCreate(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    layout: str = "grid"
    columns: int = 12
    rows: int = 12
    is_default: bool = False
    is_public: bool = False
    tags: Optional[List[str]] = None


class DashboardUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    layout: Optional[str] = None
    columns: Optional[int] = None
    rows: Optional[int] = None
    is_default: Optional[bool] = None
    is_public: Optional[bool] = None
    tags: Optional[List[str]] = None


class DashboardResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    layout: str
    columns: int
    rows: int
    is_default: bool
    is_public: bool
    tags: List[str] = []
    user_id: uuid.UUID
    widgets: List[DashboardWidgetResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
