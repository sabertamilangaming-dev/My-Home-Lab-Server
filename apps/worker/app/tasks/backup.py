import logging
import subprocess
from datetime import datetime, timezone

from app.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=600)
def create_database_backup(self):
    logger.info("Starting database backup")
    try:
        import os

        backup_dir = settings.get("BACKUP_DIR", "/var/backups/postgres")
        os.makedirs(backup_dir, exist_ok=True)

        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        filename = f"homelab_db_{timestamp}.sql.gz"
        filepath = f"{backup_dir}/{filename}"

        db_url = settings.DATABASE_URL
        db_name = db_url.rpartition("/")[-1].split("?")[0]
        db_host = "postgres"
        db_user = "homelab"
        db_password = settings.get("POSTGRES_PASSWORD", "homelab")

        env = os.environ.copy()
        env["PGPASSWORD"] = db_password

        pg_dump_cmd = [
            "pg_dump",
            "-h",
            db_host,
            "-U",
            db_user,
            "-d",
            db_name,
            "--no-owner",
            "--no-acl",
            "--format=custom",
        ]

        with open(filepath, "wb") as f:
            proc = subprocess.Popen(
                pg_dump_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                env=env,
            )
            gzip_proc = subprocess.Popen(
                ["gzip"],
                stdin=proc.stdout,
                stdout=f,
                stderr=subprocess.PIPE,
            )
            proc.stdout.close()
            stdout, stderr = gzip_proc.communicate()

        if gzip_proc.returncode != 0:
            raise RuntimeError(f"Backup failed: {stderr.decode()}")

        file_size = os.path.getsize(filepath)
        logger.info("Database backup created: %s (%d bytes)", filename, file_size)

        backup_record = {
            "filename": filename,
            "filepath": filepath,
            "size_bytes": file_size,
            "type": "database",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        async def store():
            from app.database import SessionLocal

            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO backups (filename, filepath, size_bytes, type, created_at) VALUES (:filename, :filepath, :size_bytes, :type, :created_at)",
                    backup_record,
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

        return backup_record

    except Exception as exc:
        logger.error("Database backup failed: %s", exc)
        raise self.retry(exc=exc, countdown=120)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=600)
def create_volume_backup(self, volume_name: str):
    logger.info("Starting volume backup for %s", volume_name)
    try:
        import docker as docker_sdk

        backup_dir = settings.get("BACKUP_DIR", "/var/backups/volumes")
        import os

        os.makedirs(backup_dir, exist_ok=True)

        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        filename = f"volume_{volume_name}_{timestamp}.tar.gz"
        filepath = f"{backup_dir}/{filename}"

        client = docker_sdk.from_env()
        client.volumes.get(volume_name)

        container = client.containers.run(
            "busybox:latest",
            "tar -czf - -C /volume .",
            volumes={volume_name: {"bind": "/volume", "mode": "ro"}},
            remove=True,
            detach=False,
            stdout=True,
            stderr=True,
        )

        with open(filepath, "wb") as f:
            f.write(container)

        file_size = os.path.getsize(filepath) if os.path.exists(filepath) else 0
        logger.info("Volume backup created: %s (%d bytes)", filename, file_size)

        backup_record = {
            "filename": filename,
            "filepath": filepath,
            "size_bytes": file_size,
            "type": "volume",
            "volume_name": volume_name,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        async def store():
            from app.database import SessionLocal

            async with SessionLocal() as session:
                await session.execute(
                    "INSERT INTO backups (filename, filepath, size_bytes, type, volume_name, created_at) VALUES (:filename, :filepath, :size_bytes, :type, :volume_name, :created_at)",
                    backup_record,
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

        return backup_record

    except Exception as exc:
        logger.error("Volume backup failed for %s: %s", volume_name, exc)
        raise self.retry(exc=exc, countdown=120)


@celery_app.task(bind=True, soft_time_limit=120)
def cleanup_old_backups(self):
    logger.info(
        "Cleaning up backups older than %d days", settings.BACKUP_RETENTION_DAYS
    )
    try:
        import os

        async def cleanup():
            from app.database import SessionLocal

            async with SessionLocal() as session:
                result = await session.execute(
                    "SELECT * FROM backups WHERE created_at < NOW() - INTERVAL ':days days'",
                    {"days": settings.BACKUP_RETENTION_DAYS},
                )
                old_backups = result.fetchall()

                deleted_count = 0
                for backup in old_backups:
                    try:
                        if os.path.exists(backup["filepath"]):
                            os.remove(backup["filepath"])
                        await session.execute(
                            "DELETE FROM backups WHERE id = :bid",
                            {"bid": backup["id"]},
                        )
                        deleted_count += 1
                    except Exception as e:
                        logger.error(
                            "Failed to delete backup %s: %s", backup["filename"], e
                        )

                await session.commit()
                return {"deleted": deleted_count}

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                result = asyncio.ensure_future(cleanup())
                result = asyncio.run(cleanup())
            else:
                result = loop.run_until_complete(cleanup())
        except RuntimeError:
            result = asyncio.run(cleanup())

        logger.info("Cleaned up %d old backups", result["deleted"])
        return result

    except Exception as exc:
        logger.error("Failed to cleanup old backups: %s", exc)
        raise self.retry(exc=exc, countdown=300)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=600)
def restore_from_backup(self, backup_id: str):
    logger.info("Starting restore from backup %s", backup_id)
    try:

        async def restore():
            from app.database import SessionLocal

            async with SessionLocal() as session:
                result = await session.execute(
                    "SELECT * FROM backups WHERE id = :bid",
                    {"bid": backup_id},
                )
                backup = result.fetchone()

                if not backup:
                    raise ValueError(f"Backup {backup_id} not found")

                if backup["type"] == "database":
                    _restore_database(backup["filepath"])
                elif backup["type"] == "volume":
                    _restore_volume(backup["volume_name"], backup["filepath"])

                await session.execute(
                    "UPDATE backups SET restored_at = NOW() WHERE id = :bid",
                    {"bid": backup_id},
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(restore())
            else:
                loop.run_until_complete(restore())
        except RuntimeError:
            asyncio.run(restore())

        logger.info("Restore completed for backup %s", backup_id)
        return {"backup_id": backup_id, "status": "restored"}

    except Exception as exc:
        logger.error("Restore failed for backup %s: %s", backup_id, exc)
        raise self.retry(exc=exc, countdown=60)


def _restore_database(filepath: str):
    import os

    db_url = settings.DATABASE_URL
    db_name = db_url.rpartition("/")[-1].split("?")[0]
    db_user = "homelab"
    db_password = settings.get("POSTGRES_PASSWORD", "homelab")

    env = os.environ.copy()
    env["PGPASSWORD"] = db_password

    decompress = subprocess.Popen(
        ["gunzip", "-c", filepath], stdout=subprocess.PIPE, stderr=subprocess.PIPE
    )
    pg_restore = subprocess.Popen(
        [
            "pg_restore",
            "-h",
            "postgres",
            "-U",
            db_user,
            "-d",
            db_name,
            "--no-owner",
            "--no-acl",
            "--clean",
        ],
        stdin=decompress.stdout,
        env=env,
        stderr=subprocess.PIPE,
    )
    decompress.stdout.close()
    _, stderr = pg_restore.communicate()
    if pg_restore.returncode != 0:
        raise RuntimeError(f"Database restore failed: {stderr.decode()}")


def _restore_volume(volume_name: str, filepath: str):
    import docker as docker_sdk

    client = docker_sdk.from_env()
    try:
        client.volumes.get(volume_name)
    except docker_sdk.errors.NotFound:
        client.volumes.create(volume_name)

    with open(filepath, "rb") as f:
        client.containers.run(
            "busybox:latest",
            "tar -xzf - -C /volume",
            volumes={volume_name: {"bind": "/volume", "mode": "rw"}},
            remove=True,
            detach=False,
            stdin=f,
            stderr=True,
            stdout=True,
        )
