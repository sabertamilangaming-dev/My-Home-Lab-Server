from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any, Dict, List, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class DashboardLayout(str, enum.Enum):
    GRID = "grid"
    FREE = "free"
    FLEX = "flex"
    COLUMNS = "columns"


class WidgetType(str, enum.Enum):
    CHART = "chart"
    STAT = "stat"
    TABLE = "table"
    LIST = "list"
    MAP = "map"
    FEED = "feed"
    CALENDAR = "calendar"
    IFRAME = "iframe"
    CUSTOM = "custom"


class Dashboard(Base):
    __tablename__ = "dashboards"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    layout: Mapped[DashboardLayout] = mapped_column(
        Enum(DashboardLayout), default=DashboardLayout.GRID, nullable=False
    )
    columns: Mapped[int] = mapped_column(Integer, default=12, nullable=False)
    rows: Mapped[int] = mapped_column(Integer, default=12, nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    tags: Mapped[Optional[List[str]]] = mapped_column(JSON, default=list, nullable=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship("User", back_populates="dashboards")
    widgets: Mapped[List[DashboardWidget]] = relationship(
        "DashboardWidget",
        back_populates="dashboard",
        lazy="selectin",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Dashboard {self.name}>"


class DashboardWidget(Base):
    __tablename__ = "dashboard_widgets"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    type: Mapped[WidgetType] = mapped_column(Enum(WidgetType), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    position: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    size: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)
    config: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON, default=dict, nullable=True
    )
    chart_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    data_source: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    refresh_interval: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_locked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    dashboard_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("dashboards.id", ondelete="CASCADE"),
        nullable=False,
    )

    dashboard: Mapped[Dashboard] = relationship("Dashboard", back_populates="widgets")

    def __repr__(self) -> str:
        return f"<DashboardWidget {self.title}>"
