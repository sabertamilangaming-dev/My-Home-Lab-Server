import json
import logging
from typing import Any

import redis.asyncio as aioredis

from app.config import settings

logger = logging.getLogger("homelab.socket.redis")

USER_CONNECTIONS_KEY = "socket:user_connections"
ONLINE_USERS_KEY = "socket:online_users"


class RedisManager:
    _instance: "RedisManager | None" = None
    _pool: aioredis.Redis | None = None

    def __new__(cls) -> "RedisManager":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    async def _get_redis(self) -> aioredis.Redis:
        if self._pool is None:
            try:
                self._pool = aioredis.from_url(
                    settings.redis_url,
                    encoding="utf-8",
                    decode_responses=True,
                    health_check_interval=30,
                )
                await self._pool.ping()
                logger.info("Connected to Redis at %s", settings.redis_url)
            except Exception as exc:
                logger.error("Failed to connect to Redis: %s", exc)
                raise
        return self._pool

    async def publish_event(
        self, channel: str, event: str, data: dict[str, Any]
    ) -> None:
        try:
            redis = await self._get_redis()
            message = json.dumps({"event": event, "data": data})
            await redis.publish(channel, message)
        except Exception as exc:
            logger.error("Failed to publish event to %s: %s", channel, exc)

    async def subscribe_to_channel(self, channel: str) -> aioredis.Redis | None:
        try:
            redis = await self._get_redis()
            pubsub = redis.pubsub()
            await pubsub.subscribe(channel)
            return pubsub
        except Exception as exc:
            logger.error("Failed to subscribe to channel %s: %s", channel, exc)
            return None

    async def track_user_connection(self, user_id: str, sid: str) -> None:
        try:
            redis = await self._get_redis()
            await redis.sadd(USER_CONNECTIONS_KEY, f"{user_id}:{sid}")
            await redis.sadd(ONLINE_USERS_KEY, user_id)
            await redis.expire(USER_CONNECTIONS_KEY, 86400)
            await redis.expire(ONLINE_USERS_KEY, 86400)
        except Exception as exc:
            logger.error("Failed to track user connection: %s", exc)

    async def remove_user_connection(self, user_id: str, sid: str) -> None:
        try:
            redis = await self._get_redis()
            await redis.srem(USER_CONNECTIONS_KEY, f"{user_id}:{sid}")
            remaining = await redis.sscan(
                USER_CONNECTIONS_KEY, cursor=0, match=f"{user_id}:*", count=1
            )
            if not remaining or not remaining[1]:
                await redis.srem(ONLINE_USERS_KEY, user_id)
        except Exception as exc:
            logger.error("Failed to remove user connection: %s", exc)

    async def get_online_users(self) -> list[str]:
        try:
            redis = await self._get_redis()
            users = await redis.smembers(ONLINE_USERS_KEY)
            return list(users) if users else []
        except Exception as exc:
            logger.error("Failed to get online users: %s", exc)
            return []

    async def get_user_connections(self, user_id: str) -> list[str]:
        try:
            redis = await self._get_redis()
            pattern = f"{user_id}:*"
            cursor = 0
            keys = []
            while True:
                cursor, batch = await redis.sscan(
                    USER_CONNECTIONS_KEY, cursor, match=pattern
                )
                keys.extend(batch)
                if cursor == 0:
                    break
            return [k.split(":", 1)[1] for k in keys if ":" in k]
        except Exception as exc:
            logger.error("Failed to get connections for user %s: %s", user_id, exc)
            return []

    async def close(self) -> None:
        if self._pool:
            await self._pool.close()
            self._pool = None
            logger.info("Redis connection closed")
