from __future__ import annotations

import logging

from sqlalchemy import select

from app.database import session_factory
from app.models.alert import AlertRule, AlertRuleOperator, AlertRuleType, AlertSeverity
from app.models.dashboard import Dashboard, DashboardLayout, DashboardWidget, WidgetType
from app.models.user import AuthProvider, User, UserRole
from app.services.auth import AuthService

logger = logging.getLogger(__name__)


async def seed_admin_user() -> None:
    async with session_factory() as db:
        result = await db.execute(
            select(User).where(User.email == "admin@homelab.local")
        )
        existing = result.scalar_one_or_none()
        if existing:
            logger.info("Admin user already exists, skipping")
            return

        admin_user = User(
            email="admin@homelab.local",
            username="admin",
            display_name="Administrator",
            password_hash=AuthService.hash_password("admin123"),
            role=UserRole.ADMIN,
            permissions=[
                "read:users",
                "write:users",
                "delete:users",
                "read:dashboards",
                "write:dashboards",
                "delete:dashboards",
                "read:docker",
                "write:docker",
                "read:monitoring",
                "read:alerts",
                "write:alerts",
                "read:notifications",
                "write:notifications",
                "read:ai",
                "write:ai",
                "read:storage",
                "write:storage",
            ],
            is_active=True,
            is_verified=True,
            auth_provider=AuthProvider.LOCAL,
        )
        db.add(admin_user)
        await db.flush()
        await db.refresh(admin_user)
        logger.info(f"Admin user created with id {admin_user.id}")


async def seed_default_dashboards() -> None:
    async with session_factory() as db:
        result = await db.execute(
            select(Dashboard).where(Dashboard.name == "System Overview")
        )
        if result.scalar_one_or_none():
            logger.info("Default dashboards already exist, skipping")
            return

        result = await db.execute(
            select(User).where(User.email == "admin@homelab.local")
        )
        admin = result.scalar_one_or_none()
        if not admin:
            logger.warning("Admin user not found, skipping dashboard seed")
            return

        dashboard = Dashboard(
            name="System Overview",
            description="Default system monitoring dashboard",
            layout=DashboardLayout.GRID,
            columns=12,
            rows=12,
            is_default=True,
            tags=["system", "default"],
            user_id=admin.id,
        )
        db.add(dashboard)
        await db.flush()
        await db.refresh(dashboard)

        widgets = [
            DashboardWidget(
                type=WidgetType.CHART,
                title="CPU Usage",
                description="Real-time CPU usage",
                position={"x": 0, "y": 0},
                size={"width": 4, "height": 3},
                config={"metric": "cpu.percent", "refresh": 5},
                chart_type="line",
                data_source="prometheus",
                refresh_interval=5,
                dashboard_id=dashboard.id,
            ),
            DashboardWidget(
                type=WidgetType.CHART,
                title="Memory Usage",
                description="System memory usage",
                position={"x": 4, "y": 0},
                size={"width": 4, "height": 3},
                config={"metric": "memory.percent", "refresh": 5},
                chart_type="gauge",
                data_source="prometheus",
                refresh_interval=5,
                dashboard_id=dashboard.id,
            ),
            DashboardWidget(
                type=WidgetType.STAT,
                title="Disk Usage",
                description="Overall disk usage",
                position={"x": 8, "y": 0},
                size={"width": 4, "height": 3},
                config={"metric": "disk.percent", "format": "percent"},
                data_source="prometheus",
                refresh_interval=10,
                dashboard_id=dashboard.id,
            ),
            DashboardWidget(
                type=WidgetType.LIST,
                title="Docker Containers",
                description="Running containers",
                position={"x": 0, "y": 3},
                size={"width": 6, "height": 4},
                config={"filter": "running", "max_items": 20},
                data_source="docker",
                refresh_interval=10,
                dashboard_id=dashboard.id,
            ),
            DashboardWidget(
                type=WidgetType.CHART,
                title="Network Traffic",
                description="Network I/O",
                position={"x": 6, "y": 3},
                size={"width": 6, "height": 4},
                config={"metric": "network.traffic", "interface": "eth0"},
                chart_type="area",
                data_source="prometheus",
                refresh_interval=5,
                dashboard_id=dashboard.id,
            ),
            DashboardWidget(
                type=WidgetType.STAT,
                title="System Uptime",
                description="System uptime",
                position={"x": 0, "y": 7},
                size={"width": 4, "height": 2},
                config={"metric": "system.uptime", "format": "duration"},
                data_source="prometheus",
                refresh_interval=30,
                dashboard_id=dashboard.id,
            ),
        ]

        for widget in widgets:
            db.add(widget)

        await db.commit()
        logger.info("Default dashboards and widgets created")


async def seed_default_alert_rules() -> None:
    async with session_factory() as db:
        result = await db.execute(
            select(AlertRule).where(AlertRule.name == "High CPU Usage")
        )
        if result.scalar_one_or_none():
            logger.info("Default alert rules already exist, skipping")
            return

        result = await db.execute(
            select(User).where(User.email == "admin@homelab.local")
        )
        admin = result.scalar_one_or_none()
        if not admin:
            logger.warning("Admin user not found, skipping alert rules seed")
            return

        rules = [
            AlertRule(
                name="High CPU Usage",
                description="Alert when CPU usage exceeds 90%",
                type=AlertRuleType.CPU,
                metric="cpu.percent",
                operator=AlertRuleOperator.GT,
                threshold=90.0,
                duration=60,
                severity=AlertSeverity.WARNING,
                enabled=True,
                cooldown=300,
                labels={"severity": "warning", "team": "infra"},
                annotations={"summary": "High CPU usage detected"},
                user_id=admin.id,
            ),
            AlertRule(
                name="Critical CPU Usage",
                description="Alert when CPU usage exceeds 95%",
                type=AlertRuleType.CPU,
                metric="cpu.percent",
                operator=AlertRuleOperator.GT,
                threshold=95.0,
                duration=30,
                severity=AlertSeverity.CRITICAL,
                enabled=True,
                cooldown=120,
                labels={"severity": "critical", "team": "infra"},
                annotations={"summary": "Critical CPU usage detected"},
                user_id=admin.id,
            ),
            AlertRule(
                name="High Memory Usage",
                description="Alert when memory usage exceeds 90%",
                type=AlertRuleType.MEMORY,
                metric="memory.percent",
                operator=AlertRuleOperator.GT,
                threshold=90.0,
                duration=60,
                severity=AlertSeverity.WARNING,
                enabled=True,
                cooldown=300,
                labels={"severity": "warning", "team": "infra"},
                annotations={"summary": "High memory usage detected"},
                user_id=admin.id,
            ),
            AlertRule(
                name="Disk Space Low",
                description="Alert when disk usage exceeds 85%",
                type=AlertRuleType.DISK,
                metric="disk.percent",
                operator=AlertRuleOperator.GT,
                threshold=85.0,
                duration=120,
                severity=AlertSeverity.WARNING,
                enabled=True,
                cooldown=600,
                labels={"severity": "warning", "team": "infra"},
                annotations={"summary": "Disk space is running low"},
                user_id=admin.id,
            ),
            AlertRule(
                name="Container Down",
                description="Alert when a container stops running",
                type=AlertRuleType.DOCKER,
                metric="container.state",
                operator=AlertRuleOperator.NEQ,
                threshold=1.0,
                duration=30,
                severity=AlertSeverity.CRITICAL,
                enabled=True,
                cooldown=120,
                labels={"severity": "critical", "team": "infra"},
                annotations={"summary": "Container is down"},
                user_id=admin.id,
            ),
        ]

        for rule in rules:
            db.add(rule)

        await db.commit()
        logger.info("Default alert rules created")
