import json
import logging
from typing import Any

import socketio

from app.config import settings

logger = logging.getLogger(__name__)


class SocketClient:
    def __init__(self):
        self.url = settings.SOCKET_SERVICE_URL
        self._sio: socketio.Client | None = None
        self._connected = False

    @property
    def sio(self) -> socketio.Client:
        if self._sio is None:
            self._sio = socketio.Client(
                reconnection=True,
                reconnection_attempts=10,
                reconnection_delay=1,
                reconnection_delay_max=10,
                logger=False,
                engineio_logger=False,
            )

            @self._sio.event
            def connect():
                self._connected = True
                logger.info("Connected to socket service at %s", self.url)

            @self._sio.event
            def disconnect():
                self._connected = False
                logger.warning("Disconnected from socket service")

            @self._sio.event
            def connect_error(data):
                self._connected = False
                logger.error("Socket connection error: %s", data)

        return self._sio

    def connect(self):
        if not self._connected:
            try:
                self.sio.connect(
                    self.url,
                    socketio_path="/ws/socket.io",
                    wait_timeout=5,
                    transports=["websocket", "polling"],
                )
            except Exception as exc:
                logger.warning("Failed to connect to socket service: %s", exc)

    def disconnect(self):
        if self._connected and self._sio:
            try:
                self.sio.disconnect()
            except Exception:
                pass
            self._connected = False

    def emit(self, event: str, data: Any):
        if not self._connected:
            self.connect()

        if self._connected:
            try:
                payload = json.dumps(data) if not isinstance(data, str) else data
                self.sio.emit(event, payload)
                logger.debug("Emitted event %s", event)
            except Exception as exc:
                logger.warning("Failed to emit event %s: %s", event, exc)
        else:
            logger.debug("Socket not connected, dropping event %s", event)

    def emit_metric(self, metric_type: str, data: dict):
        self.emit("metric:update", {"type": metric_type, "data": data})

    def emit_alert(self, alert: dict):
        self.emit("alert:triggered", alert)

    def emit_backup_status(self, status: dict):
        self.emit("backup:status", status)


socket_client = SocketClient()
