import logging
from datetime import datetime, timezone

import docker as docker_sdk

from app.celery_app import celery_app
from app.socket_client import socket_client

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=300)
def cleanup_unused_images(self):
    logger.info("Cleaning up unused Docker images")
    try:
        client = docker_sdk.from_env()
        result = client.images.prune(filters={"dangling": False})
        freed = result.get("SpaceReclaimed", 0)
        images_deleted = len(result.get("ImagesDeleted", []))

        logger.info(
            "Cleaned up %d images, reclaimed %d bytes",
            images_deleted,
            freed,
        )
        return {"images_deleted": images_deleted, "space_reclaimed": freed}

    except Exception as exc:
        logger.error("Failed to cleanup Docker images: %s", exc)
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(bind=True, max_retries=2, soft_time_limit=300)
def update_containers(self):
    logger.info("Checking for container updates")
    try:
        client = docker_sdk.from_env()
        updates_found = []

        for container in client.containers.list(all=True):
            try:
                image = container.image
                if not image.tags:
                    continue
                image_tag = image.tags[0]

                try:
                    image.pull(image_tag)
                    updated_image = client.images.get(image_tag)
                    if image.id != updated_image.id:
                        updates_found.append(
                            {
                                "container": container.name,
                                "image": image_tag,
                                "old_id": image.id[:12],
                                "new_id": updated_image.id[:12],
                            }
                        )
                except Exception:
                    continue
            except Exception as e:
                logger.debug("Skipping update check for %s: %s", container.name, e)
                continue

        if updates_found:
            logger.info("Found %d container updates available", len(updates_found))
        else:
            logger.info("All containers up to date")

        return {"updates_available": updates_found}

    except Exception as exc:
        logger.error("Failed to check container updates: %s", exc)
        raise self.retry(exc=exc, countdown=120)


@celery_app.task(bind=True, soft_time_limit=30)
def docker_event_listener(self):
    logger.info("Starting Docker event listener")
    try:
        client = docker_sdk.from_env()
        events = client.events(
            decode=True, since=datetime.now(timezone.utc).isoformat()
        )

        count = 0
        for event in events:
            try:
                event_data = {
                    "type": event.get("Type"),
                    "action": event.get("Action"),
                    "id": event.get("id") or event.get("Actor", {}).get("ID"),
                    "time": event.get("time"),
                    "from": event.get("from"),
                    "status": event.get("status"),
                }
                socket_client.emit("docker:event", event_data)
                count += 1
            except Exception:
                continue
            if count >= 100:
                break

        logger.info("Processed %d Docker events", count)
        return {"events_processed": count}

    except Exception as exc:
        logger.error("Docker event listener failed: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, soft_time_limit=120)
def restart_unhealthy_containers(self):
    logger.info("Checking for unhealthy containers")
    try:
        client = docker_sdk.from_env()
        restarted = []

        for container in client.containers.list(all=True):
            try:
                health = (
                    container.attrs.get("State", {}).get("Health", {}).get("Status")
                )
                if health == "unhealthy":
                    container.restart(timeout=30)
                    restarted.append(
                        {
                            "container": container.name,
                            "container_id": container.id,
                        }
                    )
                    logger.warning("Restarted unhealthy container: %s", container.name)
            except Exception as e:
                logger.error("Failed to restart container %s: %s", container.name, e)

        if restarted:
            socket_client.emit("docker:unhealthy", {"restarted": restarted})

        return {"restarted": restarted}

    except Exception as exc:
        logger.error("Failed to restart unhealthy containers: %s", exc)
        raise self.retry(exc=exc, countdown=60)
