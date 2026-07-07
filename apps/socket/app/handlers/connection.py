import logging
from typing import Any

import socketio

from app.services.auth_service import AuthService
from app.services.redis_manager import RedisManager

logger = logging.getLogger("homelab.socket.connection")

CONNECTED_CLIENTS: dict[str, dict[str, Any]] = {}


class ConnectionHandler:
    def __init__(self) -> None:
        self.auth_service = AuthService()
        self.redis = RedisManager()

    async def on_connect(
        self, sid: str, environ: dict, auth: dict | None = None
    ) -> bool:
        token = None
        if auth and "token" in auth:
            token = auth["token"]
        elif environ.get("QUERY_STRING"):
            params = dict(
                param.split("=", 1)
                for param in environ["QUERY_STRING"].split("&")
                if "=" in param
            )
            token = params.get("token")

        if not token:
            logger.warning("Connection %s rejected: no token provided", sid)
            raise socketio.exceptions.ConnectionRefusedError("Authentication required")

        user = await self.auth_service.verify_token(token)
        if not user:
            logger.warning("Connection %s rejected: invalid token", sid)
            raise socketio.exceptions.ConnectionRefusedError("Invalid or expired token")

        user_id = str(user.get("id") or user.get("sub", "unknown"))
        CONNECTED_CLIENTS[sid] = {
            "user_id": user_id,
            "user": user,
            "rooms": set(),
        }

        rooms = self.auth_service.get_user_rooms(user)

        for room in rooms:
            await self.enter_room(sid, room)
            CONNECTED_CLIENTS[sid]["rooms"].add(room)

        await self.enter_room(sid, user_id)
        await self.redis.track_user_connection(user_id, sid)

        logger.info("User %s connected (sid=%s)", user_id, sid)
        await self.emit(
            "authenticated", {"user_id": user_id, "rooms": list(rooms)}, to=sid
        )
        return True

    async def on_disconnect(self, sid: str) -> None:
        client = CONNECTED_CLIENTS.pop(sid, None)
        if client:
            user_id = client["user_id"]
            await self.redis.remove_user_connection(user_id, sid)
            logger.info("User %s disconnected (sid=%s)", user_id, sid)
        else:
            logger.debug("Unknown client disconnected (sid=%s)", sid)

    async def on_authenticate(self, sid: str, data: dict) -> None:
        token = data.get("token")
        if not token:
            await self.emit("auth_error", {"message": "Token is required"}, to=sid)
            return

        user = await self.auth_service.verify_token(token)
        if not user:
            await self.emit(
                "auth_error", {"message": "Invalid or expired token"}, to=sid
            )
            return

        user_id = str(user.get("id") or user.get("sub", "unknown"))

        if sid in CONNECTED_CLIENTS:
            old_client = CONNECTED_CLIENTS[sid]
            for room in old_client["rooms"]:
                await self.leave_room(sid, room)
            await self.redis.remove_user_connection(old_client["user_id"], sid)

        CONNECTED_CLIENTS[sid] = {
            "user_id": user_id,
            "user": user,
            "rooms": set(),
        }

        rooms = self.auth_service.get_user_rooms(user)
        for room in rooms:
            await self.enter_room(sid, room)
            CONNECTED_CLIENTS[sid]["rooms"].add(room)

        await self.enter_room(sid, user_id)
        await self.redis.track_user_connection(user_id, sid)

        await self.emit(
            "authenticated", {"user_id": user_id, "rooms": list(rooms)}, to=sid
        )
        logger.info("User %s re-authenticated (sid=%s)", user_id, sid)

    @staticmethod
    def get_connected_clients() -> dict[str, dict[str, Any]]:
        return CONNECTED_CLIENTS
