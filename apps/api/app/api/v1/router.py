from fastapi import APIRouter

from app.api.v1 import (
    auth,
    health,
    users,
    dashboard,
    docker,
    monitoring,
    alerts,
    notifications,
    ai,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(dashboard.router, prefix="/dashboards", tags=["Dashboards"])
api_router.include_router(docker.router, prefix="/docker", tags=["Docker"])
api_router.include_router(monitoring.router, prefix="/monitoring", tags=["Monitoring"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
api_router.include_router(
    notifications.router, prefix="/notifications", tags=["Notifications"]
)
api_router.include_router(ai.router, prefix="/ai", tags=["AI & Chat"])
api_router.include_router(health.router, prefix="/health", tags=["Health"])
