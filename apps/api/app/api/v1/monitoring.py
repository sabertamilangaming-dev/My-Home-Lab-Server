from __future__ import annotations

import logging

from fastapi import APIRouter, Depends

from app.models.user import User, UserRole
from app.services.auth import require_roles
from app.services.monitoring import MonitoringService

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/system")
async def get_system_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    return MonitoringService.get_system_metrics()


@router.get("/cpu")
async def get_cpu_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    return MonitoringService.get_cpu_metrics()


@router.get("/memory")
async def get_memory_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    return MonitoringService.get_memory_metrics()


@router.get("/disk")
async def get_disk_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    return {"disks": MonitoringService.get_disk_metrics()}


@router.get("/network")
async def get_network_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    return {"interfaces": MonitoringService.get_network_metrics()}


@router.get("/temperature")
async def get_temperature_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    result = MonitoringService.get_temperature_metrics()
    if result is None:
        return {"temperatures": {}, "message": "Temperature sensors not available"}
    return result


@router.get("/gpu")
async def get_gpu_metrics(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    result = MonitoringService.get_gpu_metrics()
    if result is None:
        return {"gpus": [], "message": "GPU metrics not available"}
    return {"gpus": result}


@router.post("/speed-test")
async def run_speed_test(
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
):
    return await MonitoringService.get_internet_speed()
