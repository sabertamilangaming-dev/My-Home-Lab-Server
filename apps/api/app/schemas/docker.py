from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class ContainerPort(BaseModel):
    ip: Optional[str] = None
    private_port: int
    public_port: Optional[int] = None
    type: str = "tcp"


class ContainerMount(BaseModel):
    type: str
    source: str
    destination: str
    mode: str = "rw"
    name: Optional[str] = None


class ContainerSummary(BaseModel):
    id: str
    name: str
    image: str
    status: str
    state: str
    ports: List[ContainerPort] = []
    created: datetime
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    mounts: List[ContainerMount] = []
    networks: List[str] = []
    labels: Dict[str, str] = {}


class ContainerDetail(BaseModel):
    id: str
    name: str
    image: str
    image_id: str
    command: str
    created: datetime
    status: str
    state: str
    ports: List[ContainerPort] = []
    mounts: List[ContainerMount] = []
    networks: Dict[str, Any] = {}
    env: List[str] = []
    labels: Dict[str, str] = {}
    restart_policy: Optional[str] = None
    restart_count: int = 0
    platform: Optional[str] = None
    hostname: Optional[str] = None
    user: Optional[str] = None
    working_dir: Optional[str] = None
    entrypoint: Optional[str] = None
    exposed_ports: Dict[str, Any] = {}
    health: Optional[str] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None


class ContainerStats(BaseModel):
    container_id: str
    name: str
    cpu_percent: float = 0.0
    memory_usage: int = 0
    memory_limit: int = 0
    memory_percent: float = 0.0
    network_rx: int = 0
    network_tx: int = 0
    block_read: int = 0
    block_write: int = 0
    pids: int = 0
    timestamp: datetime


class ContainerLogs(BaseModel):
    container_id: str
    logs: str


class ContainerExec(BaseModel):
    command: str
    workdir: Optional[str] = None
    env: Optional[Dict[str, str]] = None


class ExecResult(BaseModel):
    exit_code: int
    output: str
    error: Optional[str] = None


class ImageSummary(BaseModel):
    id: str
    repo_tags: List[str] = []
    created: datetime
    size: int
    virtual_size: int
    labels: Dict[str, str] = {}


class VolumeSummary(BaseModel):
    name: str
    driver: str = "local"
    mountpoint: str
    created: datetime
    status: Optional[str] = None
    labels: Dict[str, str] = {}
    scope: str = "local"
    size: Optional[int] = None


class NetworkSummary(BaseModel):
    id: str
    name: str
    driver: str = "bridge"
    scope: str = "local"
    subnet: Optional[str] = None
    gateway: Optional[str] = None
    attached_containers: int = 0
    internal: bool = False
    labels: Dict[str, str] = {}
    created: datetime


class DockerInfo(BaseModel):
    server_version: str
    os: str
    os_type: str
    architecture: str
    cpus: int
    total_memory: int
    name: str
    kernel_version: str
    operating_system: str
    docker_root_dir: str
    storage_driver: str
    nats: Optional[str] = None
    images: int = 0
    containers: int = 0
    running_containers: int = 0
    paused_containers: int = 0
    stopped_containers: int = 0
    server_time: Optional[str] = None
