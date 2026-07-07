import logging
import os
import subprocess
from datetime import datetime, timedelta, timezone

from app.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, soft_time_limit=120)
def cleanup_logs(self):
    logger.info("Starting log cleanup")
    try:
        log_dir = settings.get("LOG_DIR", "/var/log/homelab")
        retention_days = settings.LOG_RETENTION_DAYS

        if not os.path.exists(log_dir):
            logger.warning("Log directory %s does not exist", log_dir)
            return {"deleted": 0, "compressed": 0}

        cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
        deleted = 0
        compressed = 0

        for root, dirs, files in os.walk(log_dir):
            for filename in files:
                filepath = os.path.join(root, filename)
                try:
                    stat = os.stat(filepath)
                    mtime = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)

                    if mtime < cutoff:
                        os.remove(filepath)
                        deleted += 1
                        logger.debug("Deleted old log: %s", filepath)
                        continue

                    if filename.endswith(".log") and stat.st_size > 100 * 1024 * 1024:
                        import gzip

                        compressed_path = f"{filepath}.{mtime.strftime('%Y%m%d')}.gz"
                        if not os.path.exists(compressed_path):
                            with open(filepath, "rb") as f_in:
                                with gzip.open(compressed_path, "wb") as f_out:
                                    f_out.writelines(f_in)
                            os.truncate(filepath, 0)
                            compressed += 1
                            logger.debug("Compressed log: %s", filepath)
                except Exception as e:
                    logger.warning("Failed to process log file %s: %s", filepath, e)

        logger.info(
            "Log cleanup complete: deleted=%d, compressed=%d", deleted, compressed
        )
        return {"deleted": deleted, "compressed": compressed}

    except Exception as exc:
        logger.error("Log cleanup failed: %s", exc)
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(bind=True, soft_time_limit=60)
def cleanup_metrics(self):
    logger.info("Starting metrics cleanup")
    try:
        from app.database import SessionLocal

        retention_hours = int(settings.get("METRICS_RETENTION_HOURS", "24"))
        cutoff = datetime.now(timezone.utc) - timedelta(hours=retention_hours)

        async def prune():
            async with SessionLocal() as session:
                result = await session.execute(
                    "DELETE FROM metrics WHERE timestamp < :cutoff"
                    " AND type NOT IN ('system', 'docker')",
                    {"cutoff": cutoff.isoformat()},
                )
                await session.commit()
                return {"deleted": result.rowcount}

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                result = asyncio.ensure_future(prune())
                result = asyncio.run(prune())
            else:
                result = loop.run_until_complete(prune())
        except RuntimeError:
            result = asyncio.run(prune())

        logger.info("Pruned %d metric records", result["deleted"])
        return result

    except Exception as exc:
        logger.error("Metrics cleanup failed: %s", exc)
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(bind=True, soft_time_limit=600)
def database_vacuum(self):
    logger.info("Running database VACUUM ANALYZE")
    try:
        import os

        db_url = settings.DATABASE_URL
        db_name = db_url.rpartition("/")[-1].split("?")[0]
        db_user = "homelab"
        db_password = settings.get("POSTGRES_PASSWORD", "homelab")

        env = os.environ.copy()
        env["PGPASSWORD"] = db_password

        result = subprocess.run(
            [
                "psql",
                "-h",
                "postgres",
                "-U",
                db_user,
                "-d",
                db_name,
                "-c",
                "VACUUM ANALYZE",
            ],
            capture_output=True,
            text=True,
            timeout=300,
            env=env,
        )

        if result.returncode != 0:
            raise RuntimeError(f"VACUUM ANALYZE failed: {result.stderr}")

        logger.info("VACUUM ANALYZE completed successfully")
        return {"status": "completed", "output": result.stdout.strip()}

    except subprocess.TimeoutExpired:
        logger.error("VACUUM ANALYZE timed out")
        raise self.retry(exc=TimeoutError("VACUUM ANALYZE timed out"), countdown=300)
    except Exception as exc:
        logger.error("VACUUM ANALYZE failed: %s", exc)
        raise self.retry(exc=exc, countdown=300)


@celery_app.task(bind=True, soft_time_limit=300)
def optimize_indices(self):
    logger.info("Rebuilding database indices")
    try:
        import os

        db_url = settings.DATABASE_URL
        db_name = db_url.rpartition("/")[-1].split("?")[0]
        db_user = "homelab"
        db_password = settings.get("POSTGRES_PASSWORD", "homelab")

        env = os.environ.copy()
        env["PGPASSWORD"] = db_password

        tables_result = subprocess.run(
            [
                "psql",
                "-h",
                "postgres",
                "-U",
                db_user,
                "-d",
                db_name,
                "-t",
                "-c",
                "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
            ],
            capture_output=True,
            text=True,
            timeout=30,
            env=env,
        )

        if tables_result.returncode != 0:
            raise RuntimeError(f"Failed to list tables: {tables_result.stderr}")

        tables = [t.strip() for t in tables_result.stdout.splitlines() if t.strip()]

        rebuilt = []
        for table in tables:
            try:
                result = subprocess.run(
                    [
                        "psql",
                        "-h",
                        "postgres",
                        "-U",
                        db_user,
                        "-d",
                        db_name,
                        "-c",
                        f"REINDEX TABLE {table}",
                    ],
                    capture_output=True,
                    text=True,
                    timeout=60,
                    env=env,
                )
                if result.returncode == 0:
                    rebuilt.append(table)
                else:
                    logger.warning(
                        "Failed to reindex table %s: %s", table, result.stderr
                    )
            except Exception as e:
                logger.warning("Failed to reindex table %s: %s", table, e)

        logger.info("Rebuilt indices for %d/%d tables", len(rebuilt), len(tables))
        return {"tables_reindexed": rebuilt, "total_tables": len(tables)}

    except Exception as exc:
        logger.error("Index optimization failed: %s", exc)
        raise self.retry(exc=exc, countdown=300)


@celery_app.task(bind=True, soft_time_limit=30)
def health_check(self):
    logger.info("Running system health check")
    health_status = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": {},
        "healthy": True,
    }

    try:
        import psutil

        cpu = psutil.cpu_percent(interval=0.5)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage("/")
        load = psutil.getloadavg()

        health_status["checks"]["cpu"] = {
            "value": cpu,
            "status": "ok" if cpu < 90 else "warning",
        }
        health_status["checks"]["memory"] = {
            "value": memory.percent,
            "status": "ok" if memory.percent < 90 else "warning",
        }
        health_status["checks"]["disk"] = {
            "value": disk.percent,
            "status": "ok" if disk.percent < 90 else "warning",
        }
        health_status["checks"]["load"] = {
            "value": round(load[0], 2),
            "status": "ok" if load[0] < psutil.cpu_count() * 1.5 else "warning",
        }
    except Exception as e:
        health_status["checks"]["system"] = {"status": "error", "error": str(e)}
        health_status["healthy"] = False

    try:
        import httpx

        with httpx.Client(timeout=5.0) as client:
            resp = client.get(f"{settings.REDIS_URL.rpartition('/')[0]}/ping")
            health_status["checks"]["redis"] = {
                "status": "ok" if resp.status_code < 400 else "error",
            }
    except Exception as e:
        health_status["checks"]["redis"] = {"status": "error", "error": str(e)}
        health_status["healthy"] = False

    for check_name, check_result in health_status["checks"].items():
        if check_result.get("status") in ("warning", "error"):
            logger.warning("Health check %s: %s", check_name, check_result)

    logger.info(
        "Health check complete: healthy=%s, checks=%s",
        health_status["healthy"],
        len(health_status["checks"]),
    )

    return health_status
