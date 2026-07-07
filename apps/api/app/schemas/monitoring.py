from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class CpuMetrics(BaseModel):
    percent: float
    per_cpu: List[float] = []
    user: float = 0.0
    system: float = 0.0
    idle: float = 0.0
    iowait: float = 0.0
    irq: float = 0.0
    softirq: float = 0.0
    steal: float = 0.0
    guest: float = 0.0
    load_1m: float = 0.0
    load_5m: float = 0.0
    load_15m: float = 0.0
    ctx_switches: int = 0
    interrupts: int = 0
    soft_interrupts: int = 0
    syscalls: int = 0
    timestamp: datetime


class MemoryMetrics(BaseModel):
    total: int
    available: int
    used: int
    percent: float
    free: int = 0
    active: int = 0
    inactive: int = 0
    buffers: int = 0
    cached: int = 0
    shared: int = 0
    slab: int = 0
    swap_total: int = 0
    swap_used: int = 0
    swap_percent: float = 0.0
    timestamp: datetime


class DiskMetrics(BaseModel):
    device: str
    mountpoint: str
    fstype: str = ""
    total: int
    used: int
    free: int
    percent: float
    inodes_total: int = 0
    inodes_used: int = 0
    inodes_free: int = 0
    inodes_percent: float = 0.0
    read_bytes: int = 0
    write_bytes: int = 0
    read_count: int = 0
    write_count: int = 0
    read_time: int = 0
    write_time: int = 0
    timestamp: datetime


class NetworkMetrics(BaseModel):
    interface: str
    bytes_sent: int
    bytes_recv: int
    packets_sent: int
    packets_recv: int
    errin: int = 0
    errout: int = 0
    dropin: int = 0
    dropout: int = 0
    speed_sent: float = 0.0
    speed_recv: float = 0.0
    timestamp: datetime


class GpuMetrics(BaseModel):
    id: str = ""
    name: str = ""
    driver: str = ""
    temperature: Optional[float] = None
    utilization: float = 0.0
    memory_total: int = 0
    memory_used: int = 0
    memory_free: int = 0
    memory_percent: float = 0.0
    fan_speed: Optional[int] = None
    power_usage: Optional[float] = None
    power_limit: Optional[float] = None
    timestamp: datetime


class TemperatureMetrics(BaseModel):
    temperatures: Dict[str, float] = {}
    timestamp: datetime


class InternetSpeed(BaseModel):
    download_speed: float
    upload_speed: float
    latency: float = 0.0
    jitter: float = 0.0
    timestamp: datetime


class SystemMetrics(BaseModel):
    cpu: CpuMetrics
    memory: MemoryMetrics
    disks: List[DiskMetrics]
    networks: List[NetworkMetrics]
    gpus: Optional[List[GpuMetrics]] = None
    temperatures: Optional[TemperatureMetrics] = None
    uptime: float = 0.0
    boot_time: datetime
    hostname: str = ""
    platform: str = ""
    kernel: str = ""
    timestamp: datetime


class MetricsHistory(BaseModel):
    metric: str
    values: List[Dict[str, Any]] = []
    unit: str = ""
    interval: str = "1m"
