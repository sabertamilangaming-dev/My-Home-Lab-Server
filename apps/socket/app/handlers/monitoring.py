import logging
from typing import Any

from app.emitters import emit_system_metrics

logger = logging.getLogger("homelab.socket.monitoring")

METRICS_SUBSCRIBERS: dict[str, set[str]] = {}


class MonitoringHandler:
    def __init__(self) -> None:
        pass

    async def on_subscribe_metrics(
        self, sid: str, data: dict[str, Any] | None = None
    ) -> None:
        interval = (data or {}).get("interval", 5)
        METRICS_SUBSCRIBERS.setdefault(sid, set()).add("metrics")
        await self.enter_room(sid, "metrics_subscribers")
        await self.emit(
            "metrics_subscribed",
            {"interval": interval, "status": "subscribed"},
            to=sid,
        )
        logger.debug("Client %s subscribed to metrics (interval=%ds)", sid, interval)

    async def on_unsubscribe_metrics(
        self, sid: str, data: dict[str, Any] | None = None
    ) -> None:
        subs = METRICS_SUBSCRIBERS.get(sid)
        if subs:
            subs.discard("metrics")
            if not subs:
                METRICS_SUBSCRIBERS.pop(sid, None)
        await self.leave_room(sid, "metrics_subscribers")
        await self.emit("metrics_unsubscribed", {"status": "unsubscribed"}, to=sid)
        logger.debug("Client %s unsubscribed from metrics", sid)

    async def on_get_current_metrics(
        self, sid: str, data: dict[str, Any] | None = None
    ) -> None:
        await self.emit(
            "metrics_data", {"status": "request_received", "data": None}, to=sid
        )

    async def forward_metrics(self, metrics: dict[str, Any]) -> None:
        await emit_system_metrics(metrics)
        logger.debug(
            "Forwarded system metrics to %d subscribers", len(METRICS_SUBSCRIBERS)
        )

    @staticmethod
    def get_subscriber_count() -> int:
        return len(METRICS_SUBSCRIBERS)
