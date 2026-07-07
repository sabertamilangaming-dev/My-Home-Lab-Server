import logging
from typing import Any

from app.emitters import emit_container_stats

logger = logging.getLogger("homelab.socket.docker")

CONTAINER_SUBSCRIBERS: dict[str, set[str]] = {}


class DockerHandler:
    def __init__(self) -> None:
        pass

    async def on_subscribe_container(self, sid: str, container_id: str) -> None:
        if not container_id or not isinstance(container_id, str):
            await self.emit("error", {"message": "container_id is required"}, to=sid)
            return

        CONTAINER_SUBSCRIBERS.setdefault(container_id, set()).add(sid)

        room = f"container:{container_id}"
        await self.enter_room(sid, room)

        await self.emit(
            "container_subscribed",
            {"container_id": container_id, "status": "subscribed"},
            to=sid,
        )
        logger.debug("Client %s subscribed to container %s", sid, container_id)

    async def on_unsubscribe_container(self, sid: str, container_id: str) -> None:
        if not container_id or not isinstance(container_id, str):
            await self.emit("error", {"message": "container_id is required"}, to=sid)
            return

        subs = CONTAINER_SUBSCRIBERS.get(container_id)
        if subs:
            subs.discard(sid)
            if not subs:
                CONTAINER_SUBSCRIBERS.pop(container_id, None)

        room = f"container:{container_id}"
        await self.leave_room(sid, room)

        await self.emit(
            "container_unsubscribed",
            {"container_id": container_id, "status": "unsubscribed"},
            to=sid,
        )
        logger.debug("Client %s unsubscribed from container %s", sid, container_id)

    async def on_get_containers(
        self, sid: str, data: dict[str, Any] | None = None
    ) -> None:
        await self.emit(
            "containers_list",
            {"status": "request_received", "containers": []},
            to=sid,
        )

    async def forward_container_stats(
        self, container_id: str, stats: dict[str, Any]
    ) -> None:
        await emit_container_stats(container_id, stats)
        logger.debug("Forwarded stats for container %s", container_id)

    @staticmethod
    def get_subscribed_containers() -> dict[str, set[str]]:
        return CONTAINER_SUBSCRIBERS
