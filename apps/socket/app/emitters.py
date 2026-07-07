import logging
from typing import Any

logger = logging.getLogger("homelab.socket.emitters")

_sio_instance: Any = None


def set_sio_instance(sio: Any) -> None:
    global _sio_instance
    _sio_instance = sio


def _get_sio():
    if _sio_instance is None:
        raise RuntimeError("Socket.IO instance not set. Call set_sio_instance first.")
    return _sio_instance


async def emit_system_metrics(metrics: dict[str, Any]) -> None:
    sio = _get_sio()
    await sio.emit("system_metrics", metrics, room="metrics_subscribers")
    logger.debug("Emitted system_metrics to metrics_subscribers room")


async def emit_container_stats(container_id: str, stats: dict[str, Any]) -> None:
    sio = _get_sio()
    room = f"container:{container_id}"
    await sio.emit(
        "container_stats", {"container_id": container_id, "stats": stats}, room=room
    )
    logger.debug("Emitted container_stats for %s", container_id)


async def emit_container_log(container_id: str, log_line: dict[str, Any]) -> None:
    sio = _get_sio()
    room = f"logs:{container_id}"
    await sio.emit(
        "container_log", {"container_id": container_id, "log": log_line}, room=room
    )
    logger.debug("Emitted container_log for %s", container_id)


async def emit_alert(alert: dict[str, Any]) -> None:
    sio = _get_sio()
    await sio.emit("alert", alert, room="admin")
    await sio.emit("alert", alert, room="metrics_subscribers")
    logger.debug("Emitted alert to admin and metrics_subscribers rooms")


async def emit_notification(user_id: str, notification: dict[str, Any]) -> None:
    sio = _get_sio()
    user_room = f"user:{user_id}"
    await sio.emit("notification", notification, room=user_room)
    logger.debug("Emitted notification to user %s", user_id)


async def emit_docker_event(event: dict[str, Any]) -> None:
    sio = _get_sio()
    await sio.emit("docker_event", event)

    container_id = event.get("Actor", {}).get("ID") or event.get("id")
    if container_id:
        room = f"container:{container_id}"
        await sio.emit("docker_event", event, room=room)

    logger.debug("Emitted docker_event: %s/%s", event.get("Type"), event.get("Action"))


async def emit_channel_message(channel: str, event: str, data: dict[str, Any]) -> None:
    sio = _get_sio()
    await sio.emit(event, data, room=channel)
    logger.debug("Emitted %s to channel %s", event, channel)


async def emit_to_user(user_id: str, event: str, data: dict[str, Any]) -> None:
    sio = _get_sio()
    room = f"user:{user_id}"
    await sio.emit(event, data, room=room)
    logger.debug("Emitted %s to user %s", event, user_id)
