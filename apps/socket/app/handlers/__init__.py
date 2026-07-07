import logging

import socketio

from app.handlers.connection import ConnectionHandler
from app.handlers.docker import DockerHandler
from app.handlers.logs import LogsHandler
from app.handlers.monitoring import MonitoringHandler

logger = logging.getLogger("homelab.socket.namespace")


class AppNamespace(
    ConnectionHandler,
    MonitoringHandler,
    DockerHandler,
    LogsHandler,
    socketio.AsyncNamespace,
):
    def __init__(self, sio: socketio.AsyncServer) -> None:
        super().__init__(namespace="/")
        self.sio = sio

        ConnectionHandler.__init__(self)
        MonitoringHandler.__init__(self)
        DockerHandler.__init__(self)
        LogsHandler.__init__(self)

        logger.debug("AppNamespace initialized with all handlers")
