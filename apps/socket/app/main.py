import logging
from contextlib import asynccontextmanager

import socketio
import uvicorn
from socketio import AsyncRedisManager

from app.config import settings
from app.emitters import set_sio_instance
from app.handlers import AppNamespace

logger = logging.getLogger("homelab.socket")


class SocketServer:
    def __init__(self) -> None:
        self.sio = socketio.AsyncServer(
            async_mode="asgi",
            cors_allowed_origins=settings.cors_allowed_origins,
            cors_credentials=True,
            logger=logger,
            engineio_logger=logger if settings.environment == "development" else False,
        )

        set_sio_instance(self.sio)

        self._redis_manager: AsyncRedisManager | None = None
        self._attach_redis_adapter()
        self._register_namespace()

    def _attach_redis_adapter(self) -> None:
        try:
            self._redis_manager = AsyncRedisManager(settings.redis_url)
            self.sio.attach(self._redis_manager)
            logger.info("Redis adapter attached at %s", settings.redis_url)
        except Exception as exc:
            logger.warning(
                "Redis adapter failed to attach (%s). Running in single-instance mode.",
                exc,
            )

    def _register_namespace(self) -> None:
        namespace = AppNamespace(self.sio)
        self.sio.register_namespace(namespace)

    @property
    def asgi_app(self) -> socketio.ASGIApp:
        return socketio.ASGIApp(
            self.sio,
            socketio_path="socket.io",
            log_output=settings.environment == "development",
        )


@asynccontextmanager
async def lifespan(_app):
    logger.info("Socket.IO server starting")
    yield
    logger.info("Socket.IO server shutting down")


server = SocketServer()
app = server.asgi_app


def main() -> None:
    logging.basicConfig(
        level=getattr(logging, settings.log_level.upper(), logging.INFO),
        format="%(asctime)s %(levelname)-8s %(name)s %(message)s",
    )

    logger.info(
        "Starting HomelabOS Socket.IO server on 0.0.0.0:%d [%s]",
        settings.port,
        settings.environment,
    )

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.environment == "development",
        log_level=settings.log_level.lower(),
        lifespan="on",
    )


if __name__ == "__main__":
    main()
