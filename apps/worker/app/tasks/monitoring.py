import logging
from datetime import datetime, timedelta, timezone

import psutil

from app.celery_app import celery_app
from app.config import settings
from app.database import SessionLocal

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=30)
def collect_system_metrics(self):
    logger.info("Collecting system metrics")
    try:
        cpu_percent = psutil.cpu_percent(interval=1)
        cpu_count = psutil.cpu_count()
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage("/")
        load_avg = psutil.getloadavg()
        net = psutil.net_io_counters()
        boot_time = datetime.fromtimestamp(psutil.boot_time(), tz=timezone.utc)
        uptime_seconds = (datetime.now(timezone.utc) - boot_time).total_seconds()

        metrics = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "type": "system",
            "data": {
                "cpu_percent": cpu_percent,
                "cpu_count": cpu_count,
                "memory_total": memory.total,
                "memory_available": memory.available,
                "memory_percent": memory.percent,
                "disk_total": disk.total,
                "disk_used": disk.used,
                "disk_free": disk.free,
                "disk_percent": disk.percent,
                "load_1m": load_avg[0],
                "load_5m": load_avg[1],
                "load_15m": load_avg[2],
                "net_bytes_sent": net.bytes_sent,
                "net_bytes_recv": net.bytes_recv,
                "uptime_seconds": uptime_seconds,
            },
        }

        async def store():
            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO metrics (timestamp, type, data) VALUES (:ts, :type, :data)",
                    {
                        "ts": metrics["timestamp"],
                        "type": "system",
                        "data": metrics["data"],
                    },
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(store())
            else:
                loop.run_until_complete(store())
        except RuntimeError:
            asyncio.run(store())

        logger.debug("System metrics collected successfully")
        return metrics

    except Exception as exc:
        logger.error("Failed to collect system metrics: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=60)
def collect_docker_metrics(self):
    logger.info("Collecting Docker metrics")
    import docker as docker_sdk

    try:
        client = docker_sdk.from_env()
        containers = client.containers.list(all=True)
        container_stats = []

        for container in containers:
            try:
                stats = container.stats(stream=False)
                container_stats.append(
                    {
                        "container_id": container.id,
                        "container_name": container.name,
                        "container_image": container.image.tags[0]
                        if container.image.tags
                        else "unknown",
                        "status": container.status,
                        "cpu_stats": stats.get("cpu_stats", {}),
                        "memory_stats": stats.get("memory_stats", {}),
                        "network_stats": stats.get("networks", {}),
                        "blkio_stats": stats.get("blkio_stats", {}),
                        "pids_stats": stats.get("pids_stats", {}),
                        "restart_count": container.attrs.get("RestartCount", 0),
                    }
                )
            except Exception as e:
                logger.warning(
                    "Failed to get stats for container %s: %s", container.name, e
                )
                container_stats.append(
                    {
                        "container_id": container.id,
                        "container_name": container.name,
                        "status": container.status,
                        "error": str(e),
                    }
                )

        metrics = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "type": "docker",
            "data": {
                "containers": container_stats,
                "total_containers": len(containers),
            },
        }

        async def store():
            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO metrics (timestamp, type, data) VALUES (:ts, :type, :data)",
                    {
                        "ts": metrics["timestamp"],
                        "type": "docker",
                        "data": metrics["data"],
                    },
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(store())
            else:
                loop.run_until_complete(store())
        except RuntimeError:
            asyncio.run(store())

        logger.debug("Docker metrics collected for %d containers", len(container_stats))
        return metrics

    except Exception as exc:
        logger.error("Failed to collect Docker metrics: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=120)
def run_internet_speed_test(self):
    logger.info("Running internet speed test")
    import httpx
    import time

    try:
        latency_results = {}

        test_file_url = "http://speedtest.tele2.net/10MB.zip"
        upload_url = "http://speedtest.tele2.net/upload.php"

        start = time.monotonic()
        with httpx.Client(timeout=30.0) as client:
            client.get("http://8.8.8.8", timeout=5.0)
            latency = (time.monotonic() - start) * 1000
            latency_results["dns"] = round(latency, 2)

            dl_start = time.monotonic()
            dl_resp = client.get(test_file_url, timeout=60.0)
            dl_elapsed = time.monotonic() - dl_start
            dl_size_mb = len(dl_resp.content) / (1024 * 1024)
            download_speed = dl_size_mb / dl_elapsed

            upload_data = b"x" * (5 * 1024 * 1024)
            ul_start = time.monotonic()
            client.post(upload_url, files={"file": upload_data}, timeout=60.0)
            ul_elapsed = time.monotonic() - ul_start
            ul_size_mb = len(upload_data) / (1024 * 1024)
            upload_speed = ul_size_mb / ul_elapsed

        result = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "type": "speedtest",
            "data": {
                "download_speed_mbps": round(download_speed * 8, 2),
                "upload_speed_mbps": round(upload_speed * 8, 2),
                "latency_ms": latency_results,
                "server": test_file_url,
            },
        }

        async def store():
            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO metrics (timestamp, type, data) VALUES (:ts, :type, :data)",
                    {
                        "ts": result["timestamp"],
                        "type": "speedtest",
                        "data": result["data"],
                    },
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(store())
            else:
                loop.run_until_complete(store())
        except RuntimeError:
            asyncio.run(store())

        logger.info(
            "Speed test complete: %.2f Mbps down / %.2f Mbps up",
            result["data"]["download_speed_mbps"],
            result["data"]["upload_speed_mbps"],
        )
        return result

    except Exception as exc:
        logger.error("Speed test failed: %s", exc)
        raise self.retry(exc=exc, countdown=120)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=120)
def check_disk_smart(self):
    logger.info("Checking SMART status for disks")
    try:
        import subprocess
        import json

        result = subprocess.run(
            ["lsblk", "-ndo", "NAME", "-e", "7,11"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        disks = [d.strip() for d in result.stdout.splitlines() if d.strip()]
        smart_results = []

        for disk in disks:
            disk_info = {"device": f"/dev/{disk}"}
            try:
                smartctl = subprocess.run(
                    ["smartctl", "-a", "-j", f"/dev/{disk}"],
                    capture_output=True,
                    text=True,
                    timeout=30,
                )
                if smartctl.returncode == 0:
                    data = json.loads(smartctl.stdout)
                    disk_info["smart_status"] = data.get("smart_status", {})
                    disk_info["temperature"] = data.get("temperature", {}).get(
                        "current", None
                    )
                    disk_info["power_on_hours"] = data.get("power_on_time", {}).get(
                        "hours", None
                    )
                    disk_info["model_name"] = data.get("model_name", "")
                    disk_info["serial_number"] = data.get("serial_number", "")
                else:
                    disk_info["error"] = smartctl.stderr.strip()
            except Exception as e:
                disk_info["error"] = str(e)
            smart_results.append(disk_info)

        metrics = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "type": "smart",
            "data": {"disks": smart_results},
        }

        async def store():
            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO metrics (timestamp, type, data) VALUES (:ts, :type, :data)",
                    {
                        "ts": metrics["timestamp"],
                        "type": "smart",
                        "data": metrics["data"],
                    },
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(store())
            else:
                loop.run_until_complete(store())
        except RuntimeError:
            asyncio.run(store())

        logger.info("SMART check complete for %d disks", len(disks))
        return metrics

    except Exception as exc:
        logger.error("SMART check failed: %s", exc)
        raise self.retry(exc=exc, countdown=300)


@celery_app.task(bind=True, soft_time_limit=120)
def cleanup_old_metrics(self):
    logger.info(
        "Cleaning up metrics older than %d days", settings.METRICS_RETENTION_DAYS
    )
    cutoff = datetime.now(timezone.utc) - timedelta(
        days=settings.METRICS_RETENTION_DAYS
    )

    try:

        async def run_cleanup():
            async with SessionLocal() as session:
                result = await session.execute(
                    "DELETE FROM metrics WHERE timestamp < :cutoff",
                    {"cutoff": cutoff.isoformat()},
                )
                await session.commit()
                return result.rowcount

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                deleted = asyncio.ensure_future(run_cleanup())
                deleted = asyncio.run(run_cleanup())
            else:
                deleted = loop.run_until_complete(run_cleanup())
        except RuntimeError:
            deleted = asyncio.run(run_cleanup())

        logger.info("Cleaned up %d old metric records", deleted)
        return {"deleted": deleted}

    except Exception as exc:
        logger.error("Failed to cleanup old metrics: %s", exc)
        raise self.retry(exc=exc, countdown=60)
