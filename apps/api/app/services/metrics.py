from __future__ import annotations

import logging
from typing import Callable

from prometheus_client import (
    Counter,
    Gauge,
    Histogram,
    Summary,
    generate_latest,
    REGISTRY,
)

from app.config import settings

logger = logging.getLogger(__name__)

prefix = settings.METRICS_PREFIX

http_requests_total = Counter(
    f"{prefix}http_requests_total",
    "Total HTTP requests",
    ["method", "endpoint", "status"],
)

http_request_duration_seconds = Histogram(
    f"{prefix}http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method", "endpoint"],
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0, 30.0),
)

http_requests_in_progress = Gauge(
    f"{prefix}http_requests_in_progress",
    "HTTP requests currently in progress",
    ["method"],
)

active_users = Gauge(
    f"{prefix}active_users",
    "Currently active users",
)

docker_operations_total = Counter(
    f"{prefix}docker_operations_total",
    "Total Docker operations",
    ["operation", "status"],
)

docker_containers_total = Gauge(
    f"{prefix}docker_containers_total",
    "Total Docker containers",
    ["state"],
)

system_cpu_percent = Gauge(
    f"{prefix}system_cpu_percent",
    "System CPU usage percent",
)

system_memory_percent = Gauge(
    f"{prefix}system_memory_percent",
    "System memory usage percent",
)

system_memory_available_bytes = Gauge(
    f"{prefix}system_memory_available_bytes",
    "System available memory in bytes",
)

system_disk_percent = Gauge(
    f"{prefix}system_disk_percent",
    "System disk usage percent",
    ["mountpoint"],
)

system_disk_free_bytes = Gauge(
    f"{prefix}system_disk_free_bytes",
    "System disk free bytes",
    ["mountpoint"],
)

request_size_bytes = Summary(
    f"{prefix}request_size_bytes",
    "Request size in bytes",
    ["method"],
)

response_size_bytes = Summary(
    f"{prefix}response_size_bytes",
    "Response size in bytes",
    ["method"],
)


def track_docker_operation(operation: str):
    def decorator(func: Callable) -> Callable:
        def wrapper(*args, **kwargs):
            try:
                result = func(*args, **kwargs)
                docker_operations_total.labels(
                    operation=operation, status="success"
                ).inc()
                return result
            except Exception:
                docker_operations_total.labels(
                    operation=operation, status="error"
                ).inc()
                raise

        return wrapper

    return decorator


def get_metrics() -> str:
    return generate_latest(REGISTRY).decode("utf-8")
