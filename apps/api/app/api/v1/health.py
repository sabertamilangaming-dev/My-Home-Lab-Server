from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db, check_db_connection

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/")
async def health_check(db: AsyncSession = Depends(get_db)):
    db_healthy = await check_db_connection()

    health_status = {
        "status": "healthy" if db_healthy else "degraded",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": {
            "database": "healthy" if db_healthy else "unhealthy",
            "api": "healthy",
        },
    }

    return health_status


@router.get("/readiness")
async def readiness_check(db: AsyncSession = Depends(get_db)):
    db_healthy = await check_db_connection()
    if not db_healthy:
        from fastapi import Response

        return Response(
            content='{"status":"unhealthy","checks":{"database":"unhealthy"}}',
            media_type="application/json",
            status_code=503,
        )

    return {
        "status": "healthy",
        "checks": {
            "database": "healthy",
        },
    }


@router.get("/liveness")
async def liveness_check():
    return {
        "status": "alive",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
