from __future__ import annotations

import logging
import platform
import time
from datetime import datetime, timezone
from typing import Dict, List, Optional

import psutil

from app.config import settings

logger = logging.getLogger(__name__)


class MonitoringService:
    @staticmethod
    def get_cpu_metrics() -> Dict:
        cpu_percent = psutil.cpu_percent(interval=0.1)
        per_cpu = psutil.cpu_percent(interval=0.1, percpu=True)
        cpu_times = psutil.cpu_times_percent(interval=0.1)
        load_avg = psutil.getloadavg() if hasattr(psutil, "getloadavg") else (0, 0, 0)
        cpu_stats = psutil.cpu_stats() if hasattr(psutil, "cpu_stats") else None

        return {
            "percent": cpu_percent,
            "per_cpu": per_cpu,
            "user": cpu_times.user,
            "system": cpu_times.system,
            "idle": cpu_times.idle,
            "iowait": getattr(cpu_times, "iowait", 0.0),
            "irq": getattr(cpu_times, "irq", 0.0),
            "softirq": getattr(cpu_times, "softirq", 0.0),
            "steal": getattr(cpu_times, "steal", 0.0),
            "guest": getattr(cpu_times, "guest", 0.0),
            "load_1m": load_avg[0],
            "load_5m": load_avg[1],
            "load_15m": load_avg[2],
            "ctx_switches": cpu_stats.ctx_switches if cpu_stats else 0,
            "interrupts": cpu_stats.interrupts if cpu_stats else 0,
            "soft_interrupts": cpu_stats.soft_interrupts if cpu_stats else 0,
            "syscalls": cpu_stats.syscalls if cpu_stats else 0,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def get_memory_metrics() -> Dict:
        mem = psutil.virtual_memory()
        swap = psutil.swap_memory()
        return {
            "total": mem.total,
            "available": mem.available,
            "used": mem.used,
            "percent": mem.percent,
            "free": mem.free,
            "active": getattr(mem, "active", 0),
            "inactive": getattr(mem, "inactive", 0),
            "buffers": getattr(mem, "buffers", 0),
            "cached": getattr(mem, "cached", 0),
            "shared": getattr(mem, "shared", 0),
            "slab": getattr(mem, "slab", 0),
            "swap_total": swap.total,
            "swap_used": swap.used,
            "swap_percent": swap.percent,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def get_disk_metrics() -> List[Dict]:
        disks = []
        for partition in psutil.disk_partitions():
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                io_counters = psutil.disk_io_counters(perdisk=True)
                device_name = partition.device.split("/")[-1]
                disk_io = io_counters.get(device_name)

                disk_info = {
                    "device": partition.device,
                    "mountpoint": partition.mountpoint,
                    "fstype": partition.fstype,
                    "total": usage.total,
                    "used": usage.used,
                    "free": usage.free,
                    "percent": usage.percent,
                    "inodes_total": 0,
                    "inodes_used": 0,
                    "inodes_free": 0,
                    "inodes_percent": 0.0,
                    "read_bytes": disk_io.read_bytes if disk_io else 0,
                    "write_bytes": disk_io.write_bytes if disk_io else 0,
                    "read_count": disk_io.read_count if disk_io else 0,
                    "write_count": disk_io.write_count if disk_io else 0,
                    "read_time": disk_io.read_time if disk_io else 0,
                    "write_time": disk_io.write_time if disk_io else 0,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }

                try:
                    inodes = psutil.disk_inodes(partition.mountpoint)
                    disk_info["inodes_total"] = inodes.total
                    disk_info["inodes_used"] = inodes.used
                    disk_info["inodes_free"] = inodes.free
                    if inodes.total > 0:
                        disk_info["inodes_percent"] = round(
                            (inodes.used / inodes.total) * 100, 2
                        )
                except Exception:
                    pass

                disks.append(disk_info)
            except PermissionError:
                continue
            except Exception as e:
                logger.warning(
                    f"Error getting disk metrics for {partition.mountpoint}: {e}"
                )
                continue
        return disks

    @staticmethod
    def get_network_metrics() -> List[Dict]:
        networks = []
        io_counters = psutil.net_io_counters(pernic=True)
        net_if_addrs = psutil.net_if_addrs()
        prev_io = getattr(MonitoringService, "_prev_network_io", None)
        prev_time = getattr(MonitoringService, "_prev_network_time", None)
        current_time = time.time()

        for interface, addrs in net_if_addrs.items():
            if interface == "lo":
                continue
            if interface not in io_counters:
                continue

            counter = io_counters[interface]
            speed_sent = 0.0
            speed_recv = 0.0

            if prev_io and interface in prev_io and prev_time:
                time_diff = current_time - prev_time
                if time_diff > 0:
                    speed_sent = (
                        counter.bytes_sent - prev_io[interface].bytes_sent
                    ) / time_diff
                    speed_recv = (
                        counter.bytes_recv - prev_io[interface].bytes_recv
                    ) / time_diff

            networks.append(
                {
                    "interface": interface,
                    "bytes_sent": counter.bytes_sent,
                    "bytes_recv": counter.bytes_recv,
                    "packets_sent": counter.packets_sent,
                    "packets_recv": counter.packets_recv,
                    "errin": counter.errin,
                    "errout": counter.errout,
                    "dropin": counter.dropin,
                    "dropout": counter.dropout,
                    "speed_sent": max(0, speed_sent),
                    "speed_recv": max(0, speed_recv),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
            )

        MonitoringService._prev_network_io = io_counters
        MonitoringService._prev_network_time = current_time

        return networks

    @staticmethod
    def get_system_metrics() -> Dict:
        boot_time = datetime.fromtimestamp(psutil.boot_time(), tz=timezone.utc)
        uptime = time.time() - psutil.boot_time()

        cpu = MonitoringService.get_cpu_metrics()
        memory = MonitoringService.get_memory_metrics()
        disks = MonitoringService.get_disk_metrics()
        networks = MonitoringService.get_network_metrics()
        gpus = MonitoringService.get_gpu_metrics() if settings.GPU_ENABLED else None
        temps = (
            MonitoringService.get_temperature_metrics()
            if settings.TEMPERATURE_ENABLED
            else None
        )

        return {
            "cpu": cpu,
            "memory": memory,
            "disks": disks,
            "networks": networks,
            "gpus": gpus,
            "temperatures": temps,
            "uptime": uptime,
            "boot_time": boot_time.isoformat(),
            "hostname": platform.node(),
            "platform": platform.system(),
            "kernel": platform.release(),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def get_gpu_metrics() -> Optional[List[Dict]]:
        try:
            import subprocess

            result = subprocess.run(
                [
                    "nvidia-smi",
                    "--query-gpu=index,name,driver_version,temperature.gpu,utilization.gpu,memory.total,memory.used,memory.free,fan.speed,power.draw,power.limit",
                    "--format=csv,noheader,nounits",
                ],
                capture_output=True,
                text=True,
                timeout=5,
            )
            gpus = []
            for line in result.stdout.strip().split("\n"):
                if not line.strip():
                    continue
                parts = [p.strip() for p in line.split(",")]
                if len(parts) >= 5:
                    gpus.append(
                        {
                            "id": parts[0] if len(parts) > 0 else "",
                            "name": parts[1] if len(parts) > 1 else "",
                            "driver": parts[2] if len(parts) > 2 else "",
                            "temperature": float(parts[3])
                            if len(parts) > 3 and parts[3]
                            else None,
                            "utilization": float(parts[4])
                            if len(parts) > 4 and parts[4]
                            else 0.0,
                            "memory_total": int(parts[5])
                            if len(parts) > 5 and parts[5]
                            else 0,
                            "memory_used": int(parts[6])
                            if len(parts) > 6 and parts[6]
                            else 0,
                            "memory_free": int(parts[7])
                            if len(parts) > 7 and parts[7]
                            else 0,
                            "memory_percent": (int(parts[6]) / int(parts[5]) * 100)
                            if len(parts) > 6
                            and len(parts) > 5
                            and parts[5]
                            and parts[6]
                            and int(parts[5]) > 0
                            else 0.0,
                            "fan_speed": int(parts[8])
                            if len(parts) > 8 and parts[8]
                            else None,
                            "power_usage": float(parts[9])
                            if len(parts) > 9 and parts[9]
                            else None,
                            "power_limit": float(parts[10])
                            if len(parts) > 10 and parts[10]
                            else None,
                            "timestamp": datetime.now(timezone.utc).isoformat(),
                        }
                    )
            return gpus if gpus else None
        except FileNotFoundError:
            logger.debug("nvidia-smi not found, GPU metrics unavailable")
            return None
        except Exception as e:
            logger.warning(f"Error getting GPU metrics: {e}")
            return None

    @staticmethod
    def get_temperature_metrics() -> Optional[Dict]:
        try:
            temps = psutil.sensors_temperatures()
            if not temps:
                return None
            result = {}
            for name, entries in temps.items():
                for entry in entries:
                    key = f"{name}_{entry.label}" if entry.label else name
                    result[key] = entry.current
            if not result:
                return None
            return {
                "temperatures": result,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        except AttributeError:
            logger.debug("sensors_temperatures not available on this platform")
            return None
        except Exception as e:
            logger.warning(f"Error getting temperature metrics: {e}")
            return None

    @staticmethod
    async def get_internet_speed() -> Dict:
        import httpx
        import time

        logger.info("Starting internet speed test")

        result = {
            "download_speed": 0.0,
            "upload_speed": 0.0,
            "latency": 0.0,
            "jitter": 0.0,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        try:
            start = time.time()
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.get("https://www.google.com")
            result["latency"] = round((time.time() - start) * 1000, 2)

            download_url = "http://speedtest.tele2.net/10MB.zip"
            start = time.time()
            async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
                r = await client.get(download_url)
            elapsed = time.time() - start
            if elapsed > 0:
                result["download_speed"] = round(
                    (len(r.content) * 8) / (elapsed * 1_000_000), 2
                )
        except Exception as e:
            logger.warning(f"Speed test error: {e}")

        return result
