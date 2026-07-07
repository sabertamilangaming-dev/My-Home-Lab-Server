from __future__ import annotations

import logging

from docker.errors import DockerException, NotFound
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.models.user import User, UserRole
from app.schemas.docker import ContainerExec
from app.services.auth import require_roles
from app.services.docker import DockerService

logger = logging.getLogger(__name__)

router = APIRouter()


def _handle_docker_error(e: Exception) -> None:
    if isinstance(e, NotFound):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    if isinstance(e, DockerException):
        logger.error(f"Docker error: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=f"Docker error: {str(e)}"
        )
    logger.error(f"Unexpected error: {e}")
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
    )


@router.get("/containers")
async def list_containers(
    all: bool = Query(True),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        containers = DockerService.list_containers(all=all)
        return {"containers": containers, "total": len(containers)}
    except Exception as e:
        _handle_docker_error(e)


@router.get("/containers/{container_id}")
async def get_container(
    container_id: str,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        return DockerService.get_container(container_id)
    except Exception as e:
        _handle_docker_error(e)


@router.get("/containers/{container_id}/stats")
async def get_container_stats(
    container_id: str,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        return DockerService.get_container_stats(container_id)
    except Exception as e:
        _handle_docker_error(e)


@router.get("/containers/{container_id}/logs")
async def get_container_logs(
    container_id: str,
    tail: int = Query(100, ge=1, le=10000),
    timestamps: bool = Query(False),
    stdout: bool = Query(True),
    stderr: bool = Query(True),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        logs = DockerService.get_container_logs(
            container_id=container_id,
            tail=tail,
            timestamps=timestamps,
            stdout=stdout,
            stderr=stderr,
        )
        return {"container_id": container_id, "logs": logs}
    except Exception as e:
        _handle_docker_error(e)


@router.post("/containers/{container_id}/start")
async def start_container(
    container_id: str,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        DockerService.start_container(container_id)
        return {"message": f"Container {container_id} started", "status": "started"}
    except Exception as e:
        _handle_docker_error(e)


@router.post("/containers/{container_id}/stop")
async def stop_container(
    container_id: str,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        DockerService.stop_container(container_id)
        return {"message": f"Container {container_id} stopped", "status": "stopped"}
    except Exception as e:
        _handle_docker_error(e)


@router.post("/containers/{container_id}/restart")
async def restart_container(
    container_id: str,
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        DockerService.restart_container(container_id)
        return {"message": f"Container {container_id} restarted", "status": "restarted"}
    except Exception as e:
        _handle_docker_error(e)


@router.post("/containers/{container_id}/exec")
async def exec_in_container(
    container_id: str,
    exec_request: ContainerExec,
    current_user: User = Depends(require_roles([UserRole.ADMIN])),
):
    try:
        result = DockerService.exec_command(
            container_id=container_id,
            command=exec_request.command,
            workdir=exec_request.workdir,
            env=exec_request.env,
        )
        return result
    except Exception as e:
        _handle_docker_error(e)


@router.get("/images")
async def list_images(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        images = DockerService.list_images()
        return {"images": images, "total": len(images)}
    except Exception as e:
        _handle_docker_error(e)


@router.get("/volumes")
async def list_volumes(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        volumes = DockerService.list_volumes()
        return {"volumes": volumes, "total": len(volumes)}
    except Exception as e:
        _handle_docker_error(e)


@router.get("/networks")
async def list_networks(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        networks = DockerService.list_networks()
        return {"networks": networks, "total": len(networks)}
    except Exception as e:
        _handle_docker_error(e)


@router.get("/info")
async def docker_info(
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.OPERATOR])),
):
    try:
        return DockerService.get_system_info()
    except Exception as e:
        _handle_docker_error(e)
