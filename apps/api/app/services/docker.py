from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import docker
from docker import DockerClient
from docker.errors import DockerException, NotFound

from app.config import settings

logger = logging.getLogger(__name__)

_client: Optional[DockerClient] = None


def get_docker_client() -> DockerClient:
    global _client
    if _client is None:
        try:
            if settings.DOCKER_HOST:
                if settings.DOCKER_TLS_VERIFY:
                    tls_config = docker.tls.TLSConfig(
                        client_cert=(
                            f"{settings.DOCKER_CERT_PATH}/cert.pem",
                            f"{settings.DOCKER_CERT_PATH}/key.pem",
                        ),
                        ca_cert=f"{settings.DOCKER_CERT_PATH}/ca.pem",
                        verify=True,
                    )
                    _client = docker.DockerClient(
                        base_url=settings.DOCKER_HOST, tls=tls_config
                    )
                else:
                    _client = docker.DockerClient(base_url=settings.DOCKER_HOST)
            else:
                _client = docker.from_env()
            _client.ping()
            logger.info("Docker client initialized successfully")
        except DockerException as e:
            logger.error(f"Failed to connect to Docker: {e}")
            raise
    return _client


class DockerService:
    @staticmethod
    def list_containers(
        all: bool = True, filters: Optional[Dict[str, str]] = None
    ) -> List[Dict[str, Any]]:
        try:
            client = get_docker_client()
            containers = client.containers.list(all=all, filters=filters)
            result = []
            for c in containers:
                attrs = c.attrs
                ports = []
                for container_port, host_ports in (
                    attrs.get("NetworkSettings", {}).get("Ports", {}) or {}
                ).items():
                    if host_ports:
                        for hp in host_ports:
                            ports.append(
                                {
                                    "ip": hp.get("HostIp"),
                                    "private_port": int(container_port.split("/")[0]),
                                    "public_port": int(hp["HostPort"])
                                    if hp.get("HostPort")
                                    else None,
                                    "type": container_port.split("/")[1]
                                    if "/" in container_port
                                    else "tcp",
                                }
                            )
                    else:
                        ports.append(
                            {
                                "ip": None,
                                "private_port": int(container_port.split("/")[0]),
                                "public_port": None,
                                "type": container_port.split("/")[1]
                                if "/" in container_port
                                else "tcp",
                            }
                        )

                mounts = []
                for m in attrs.get("Mounts", []):
                    mounts.append(
                        {
                            "type": m.get("Type", ""),
                            "source": m.get("Source", ""),
                            "destination": m.get("Destination", ""),
                            "mode": m.get("Mode", "rw"),
                            "name": m.get("Name"),
                        }
                    )

                networks = list(
                    attrs.get("NetworkSettings", {}).get("Networks", {}).keys()
                )

                created_str = attrs.get("Created", "")
                created = (
                    datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                    if created_str
                    else datetime.now(timezone.utc)
                )

                state = attrs.get("State", {})
                started = state.get("StartedAt", "")
                finished = state.get("FinishedAt", "")
                started_at = (
                    datetime.fromisoformat(started.replace("Z", "+00:00"))
                    if started
                    else None
                )
                finished_at = (
                    datetime.fromisoformat(finished.replace("Z", "+00:00"))
                    if finished
                    else None
                )

                result.append(
                    {
                        "id": c.id,
                        "name": c.name,
                        "image": c.image.tags[0]
                        if c.image.tags
                        else attrs.get("Config", {}).get("Image", ""),
                        "status": c.status,
                        "state": state.get("Status", ""),
                        "ports": ports,
                        "created": created.isoformat()
                        if isinstance(created, datetime)
                        else created,
                        "started_at": started_at.isoformat() if started_at else None,
                        "finished_at": finished_at.isoformat() if finished_at else None,
                        "mounts": mounts,
                        "networks": networks,
                        "labels": attrs.get("Config", {}).get("Labels", {}),
                    }
                )
            return result
        except DockerException as e:
            logger.error(f"Error listing containers: {e}")
            raise

    @staticmethod
    def get_container(container_id: str) -> Dict[str, Any]:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            attrs = c.attrs
            state = attrs.get("State", {})
            config = attrs.get("Config", {})

            ports = []
            for container_port, host_ports in (
                attrs.get("NetworkSettings", {}).get("Ports", {}) or {}
            ).items():
                if host_ports:
                    for hp in host_ports:
                        ports.append(
                            {
                                "ip": hp.get("HostIp"),
                                "private_port": int(container_port.split("/")[0]),
                                "public_port": int(hp["HostPort"])
                                if hp.get("HostPort")
                                else None,
                                "type": container_port.split("/")[1]
                                if "/" in container_port
                                else "tcp",
                            }
                        )
                else:
                    ports.append(
                        {
                            "ip": None,
                            "private_port": int(container_port.split("/")[0]),
                            "public_port": None,
                            "type": container_port.split("/")[1]
                            if "/" in container_port
                            else "tcp",
                        }
                    )

            mounts = []
            for m in attrs.get("Mounts", []):
                mounts.append(
                    {
                        "type": m.get("Type", ""),
                        "source": m.get("Source", ""),
                        "destination": m.get("Destination", ""),
                        "mode": m.get("Mode", "rw"),
                        "name": m.get("Name"),
                    }
                )

            created_str = attrs.get("Created", "")
            created = (
                datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                if created_str
                else datetime.now(timezone.utc)
            )
            started = state.get("StartedAt", "")
            finished = state.get("FinishedAt", "")
            started_at = (
                datetime.fromisoformat(started.replace("Z", "+00:00"))
                if started
                else None
            )
            finished_at = (
                datetime.fromisoformat(finished.replace("Z", "+00:00"))
                if finished
                else None
            )

            health = None
            if state.get("Health"):
                health = state["Health"].get("Status")

            return {
                "id": c.id,
                "name": c.name,
                "image": c.image.tags[0] if c.image.tags else config.get("Image", ""),
                "image_id": attrs.get("Image", ""),
                "command": " ".join(config.get("Cmd", [])),
                "created": created.isoformat()
                if isinstance(created, datetime)
                else created,
                "status": c.status,
                "state": state.get("Status", ""),
                "ports": ports,
                "mounts": mounts,
                "networks": attrs.get("NetworkSettings", {}).get("Networks", {}),
                "env": config.get("Env", []),
                "labels": config.get("Labels", {}),
                "restart_policy": attrs.get("HostConfig", {})
                .get("RestartPolicy", {})
                .get("Name"),
                "restart_count": attrs.get("RestartCount", 0),
                "platform": config.get("Platform"),
                "hostname": config.get("Hostname"),
                "user": config.get("User"),
                "working_dir": config.get("WorkingDir"),
                "entrypoint": config.get("Entrypoint"),
                "exposed_ports": config.get("ExposedPorts", {}),
                "health": health,
                "started_at": started_at.isoformat() if started_at else None,
                "finished_at": finished_at.isoformat() if finished_at else None,
            }
        except NotFound:
            logger.error(f"Container {container_id} not found")
            raise
        except DockerException as e:
            logger.error(f"Error getting container {container_id}: {e}")
            raise

    @staticmethod
    def get_container_stats(container_id: str) -> Dict[str, Any]:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            stats = c.stats(stream=False)
            cpu_delta = (
                stats["cpu_stats"]["cpu_usage"]["total_usage"]
                - stats["precpu_stats"]["cpu_usage"]["total_usage"]
            )
            system_delta = (
                stats["cpu_stats"]["system_cpu_usage"]
                - stats["precpu_stats"]["system_cpu_usage"]
            )
            num_cpus = stats["cpu_stats"]["online_cpus"] or 1
            cpu_percent = 0.0
            if system_delta > 0 and cpu_delta > 0:
                cpu_percent = (cpu_delta / system_delta) * num_cpus * 100.0

            mem_stats = stats.get("memory_stats", {})
            mem_usage = mem_stats.get("usage", 0)
            mem_limit = mem_stats.get("limit", 1)
            mem_percent = (mem_usage / mem_limit) * 100.0 if mem_limit > 0 else 0.0

            net_stats = stats.get("networks", {})
            net_rx = sum(n.get("rx_bytes", 0) for n in net_stats.values())
            net_tx = sum(n.get("tx_bytes", 0) for n in net_stats.values())

            blk_stats = stats.get("blkio_stats", {})
            blk_read = sum(
                s.get("value", 0)
                for s in blk_stats.get("io_service_bytes_recursive", [])
            )
            blk_write = sum(
                s.get("value", 0) for s in blk_stats.get("io_serviced_recursive", [])
            )

            return {
                "container_id": container_id,
                "name": c.name,
                "cpu_percent": round(cpu_percent, 2),
                "memory_usage": mem_usage,
                "memory_limit": mem_limit,
                "memory_percent": round(mem_percent, 2),
                "network_rx": net_rx,
                "network_tx": net_tx,
                "block_read": blk_read,
                "block_write": blk_write,
                "pids": stats.get("pids_stats", {}).get("current", 0),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        except NotFound:
            logger.error(f"Container {container_id} not found for stats")
            raise
        except DockerException as e:
            logger.error(f"Error getting container stats: {e}")
            raise

    @staticmethod
    def get_container_logs(
        container_id: str,
        tail: int = 100,
        since: Optional[str] = None,
        until: Optional[str] = None,
        timestamps: bool = False,
        stdout: bool = True,
        stderr: bool = True,
    ) -> str:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            kwargs = {
                "tail": tail,
                "timestamps": timestamps,
                "stdout": stdout,
                "stderr": stderr,
            }
            if since:
                kwargs["since"] = since
            if until:
                kwargs["until"] = until
            logs = c.logs(**kwargs)
            if isinstance(logs, bytes):
                logs = logs.decode("utf-8", errors="replace")
            return logs
        except NotFound:
            logger.error(f"Container {container_id} not found for logs")
            raise
        except DockerException as e:
            logger.error(f"Error getting container logs: {e}")
            raise

    @staticmethod
    def start_container(container_id: str) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.start()
            logger.info(f"Container {container_id} started")
            return True
        except NotFound:
            logger.error(f"Container {container_id} not found")
            raise
        except DockerException as e:
            logger.error(f"Error starting container {container_id}: {e}")
            raise

    @staticmethod
    def stop_container(container_id: str, timeout: int = 10) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.stop(timeout=timeout)
            logger.info(f"Container {container_id} stopped")
            return True
        except NotFound:
            logger.error(f"Container {container_id} not found")
            raise
        except DockerException as e:
            logger.error(f"Error stopping container {container_id}: {e}")
            raise

    @staticmethod
    def restart_container(container_id: str, timeout: int = 10) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.restart(timeout=timeout)
            logger.info(f"Container {container_id} restarted")
            return True
        except NotFound:
            logger.error(f"Container {container_id} not found")
            raise
        except DockerException as e:
            logger.error(f"Error restarting container {container_id}: {e}")
            raise

    @staticmethod
    def pause_container(container_id: str) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.pause()
            logger.info(f"Container {container_id} paused")
            return True
        except NotFound:
            raise
        except DockerException as e:
            logger.error(f"Error pausing container {container_id}: {e}")
            raise

    @staticmethod
    def unpause_container(container_id: str) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.unpause()
            logger.info(f"Container {container_id} unpaused")
            return True
        except NotFound:
            raise
        except DockerException as e:
            logger.error(f"Error unpausing container {container_id}: {e}")
            raise

    @staticmethod
    def remove_container(container_id: str, force: bool = True) -> bool:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            c.remove(force=force)
            logger.info(f"Container {container_id} removed")
            return True
        except NotFound:
            logger.error(f"Container {container_id} not found")
            raise
        except DockerException as e:
            logger.error(f"Error removing container {container_id}: {e}")
            raise

    @staticmethod
    def exec_command(
        container_id: str,
        command: str,
        workdir: Optional[str] = None,
        env: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        try:
            client = get_docker_client()
            c = client.containers.get(container_id)
            exec_kwargs = {}
            if workdir:
                exec_kwargs["workdir"] = workdir
            if env:
                exec_kwargs["environment"] = env
            exit_code, output = c.exec_run(cmd=command, **exec_kwargs)
            output_str = (
                output.decode("utf-8", errors="replace")
                if isinstance(output, bytes)
                else str(output)
            )
            return {
                "exit_code": exit_code,
                "output": output_str,
                "error": None if exit_code == 0 else output_str,
            }
        except NotFound:
            logger.error(f"Container {container_id} not found for exec")
            raise
        except DockerException as e:
            logger.error(f"Error executing command in container {container_id}: {e}")
            raise

    @staticmethod
    def list_images() -> List[Dict[str, Any]]:
        try:
            client = get_docker_client()
            images = client.images.list()
            result = []
            for img in images:
                attrs = img.attrs
                created_str = attrs.get("Created", "")
                created = (
                    datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                    if created_str
                    else datetime.now(timezone.utc)
                )
                result.append(
                    {
                        "id": img.id,
                        "repo_tags": img.tags or [],
                        "created": created.isoformat()
                        if isinstance(created, datetime)
                        else created,
                        "size": attrs.get("Size", 0),
                        "virtual_size": attrs.get("VirtualSize", 0),
                        "labels": attrs.get("Labels", {}),
                    }
                )
            return result
        except DockerException as e:
            logger.error(f"Error listing images: {e}")
            raise

    @staticmethod
    def list_volumes() -> List[Dict[str, Any]]:
        try:
            client = get_docker_client()
            volumes = client.volumes.list()
            result = []
            for v in volumes:
                attrs = v.attrs
                created_str = attrs.get("CreatedAt", "")
                created = (
                    datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                    if created_str
                    else datetime.now(timezone.utc)
                )
                result.append(
                    {
                        "name": v.name,
                        "driver": attrs.get("Driver", "local"),
                        "mountpoint": attrs.get("Mountpoint", ""),
                        "created": created.isoformat()
                        if isinstance(created, datetime)
                        else created,
                        "status": attrs.get("Status"),
                        "labels": attrs.get("Labels", {}),
                        "scope": attrs.get("Scope", "local"),
                        "size": attrs.get("UsageData", {}).get("Size")
                        if attrs.get("UsageData")
                        else None,
                    }
                )
            return result
        except DockerException as e:
            logger.error(f"Error listing volumes: {e}")
            raise

    @staticmethod
    def list_networks() -> List[Dict[str, Any]]:
        try:
            client = get_docker_client()
            networks = client.networks.list()
            result = []
            for n in networks:
                attrs = n.attrs
                created_str = attrs.get("Created", "")
                created = (
                    datetime.fromisoformat(created_str.replace("Z", "+00:00"))
                    if created_str
                    else datetime.now(timezone.utc)
                )
                ipam = attrs.get("IPAM", {})
                config = ipam.get("Config", [{}])[0] if ipam.get("Config") else {}
                result.append(
                    {
                        "id": n.id,
                        "name": n.name,
                        "driver": attrs.get("Driver", "bridge"),
                        "scope": attrs.get("Scope", "local"),
                        "subnet": config.get("Subnet"),
                        "gateway": config.get("Gateway"),
                        "attached_containers": len(attrs.get("Containers", {})),
                        "internal": attrs.get("Internal", False),
                        "labels": attrs.get("Labels", {}),
                        "created": created.isoformat()
                        if isinstance(created, datetime)
                        else created,
                    }
                )
            return result
        except DockerException as e:
            logger.error(f"Error listing networks: {e}")
            raise

    @staticmethod
    def get_system_info() -> Dict[str, Any]:
        try:
            client = get_docker_client()
            info = client.info()
            return {
                "server_version": info.get("ServerVersion", ""),
                "os": info.get("OSType", ""),
                "os_type": info.get("OS", ""),
                "architecture": info.get("Architecture", ""),
                "cpus": info.get("NCPU", 0),
                "total_memory": info.get("MemTotal", 0),
                "name": info.get("Name", ""),
                "kernel_version": info.get("KernelVersion", ""),
                "operating_system": info.get("OperatingSystem", ""),
                "docker_root_dir": info.get("DockerRootDir", ""),
                "storage_driver": info.get("Driver", ""),
                "images": info.get("Images", 0),
                "containers": info.get("Containers", 0),
                "running_containers": info.get("ContainersRunning", 0),
                "paused_containers": info.get("ContainersPaused", 0),
                "stopped_containers": info.get("ContainersStopped", 0),
                "server_time": info.get("SystemTime"),
            }
        except DockerException as e:
            logger.error(f"Error getting Docker info: {e}")
            raise
