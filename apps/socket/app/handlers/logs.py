import logging
from typing import Any

from app.emitters import emit_container_log

logger = logging.getLogger("homelab.socket.logs")

LOG_SUBSCRIBERS: dict[str, set[str]] = {}


class LogsHandler:
    def __init__(self) -> None:
        pass

    async def on_subscribe_logs(self, sid: str, data: dict[str, Any]) -> None:
        container_id = data.get("container_id") if isinstance(data, dict) else data
        if not container_id or not isinstance(container_id, str):
            await self.emit("error", {"message": "container_id is required"}, to=sid)
            return

        options = data.get("options", {}) if isinstance(data, dict) else {}
        tail = options.get("tail", 100)
        follow = options.get("follow", True)

        LOG_SUBSCRIBERS.setdefault(container_id, set()).add(sid)

        room = f"logs:{container_id}"
        await self.enter_room(sid, room)

        await self.emit(
            "logs_subscribed",
            {
                "container_id": container_id,
                "tail": tail,
                "follow": follow,
                "status": "subscribed",
            },
            to=sid,
        )
        logger.debug(
            "Client %s subscribed to logs for container %s (tail=%d, follow=%s)",
            sid,
            container_id,
            tail,
            follow,
        )

    async def on_unsubscribe_logs(self, sid: str, data: dict[str, Any]) -> None:
        container_id = data.get("container_id") if isinstance(data, dict) else data
        if not container_id:
            containers_to_remove = []
            for cid, subscribers in LOG_SUBSCRIBERS.items():
                if sid in subscribers:
                    subscribers.discard(sid)
                    await self.leave_room(sid, f"logs:{cid}")
                    if not subscribers:
                        containers_to_remove.append(cid)
            for cid in containers_to_remove:
                LOG_SUBSCRIBERS.pop(cid, None)

            await self.emit("logs_unsubscribed", {"status": "unsubscribed_all"}, to=sid)
            logger.debug("Client %s unsubscribed from all log streams", sid)
            return

        subs = LOG_SUBSCRIBERS.get(container_id)
        if subs:
            subs.discard(sid)
            if not subs:
                LOG_SUBSCRIBERS.pop(container_id, None)

        await self.leave_room(sid, f"logs:{container_id}")

        await self.emit(
            "logs_unsubscribed",
            {"container_id": container_id, "status": "unsubscribed"},
            to=sid,
        )
        logger.debug(
            "Client %s unsubscribed from logs for container %s", sid, container_id
        )

    async def forward_log_line(
        self, container_id: str, log_line: dict[str, Any]
    ) -> None:
        await emit_container_log(container_id, log_line)
