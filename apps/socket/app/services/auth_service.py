import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger("homelab.socket.auth")


class AuthService:
    def __init__(self) -> None:
        self._http_client: httpx.AsyncClient | None = None

    async def _get_client(self) -> httpx.AsyncClient:
        if self._http_client is None:
            self._http_client = httpx.AsyncClient(timeout=10.0)
        return self._http_client

    async def verify_token(self, token: str) -> dict[str, Any] | None:
        if not token:
            return None

        try:
            client = await self._get_client()
            response = await client.post(
                f"{settings.api_url}/api/auth/verify",
                json={"token": token},
                headers={"Authorization": f"Bearer {token}"},
            )

            if response.status_code == 200:
                data = response.json()
                user = data.get("user") or data
                return user

            logger.warning("Token verification failed: HTTP %d", response.status_code)
            return None

        except httpx.TimeoutException:
            logger.error("Auth service timeout while verifying token")
            return None
        except httpx.RequestError as exc:
            logger.error("Auth service request error: %s", exc)
            return None
        except Exception as exc:
            logger.exception("Unexpected error during token verification: %s", exc)
            return None

    async def close(self) -> None:
        if self._http_client:
            await self._http_client.aclose()
            self._http_client = None

    @staticmethod
    def get_user_rooms(user: dict[str, Any]) -> list[str]:
        rooms: list[str] = []

        user_id = str(user.get("id") or user.get("sub", ""))
        if user_id:
            rooms.append(f"user:{user_id}")

        role = user.get("role")
        if role:
            rooms.append(f"role:{role}")

        roles = user.get("roles", [])
        if isinstance(roles, list):
            for r in roles:
                room = f"role:{r}"
                if room not in rooms:
                    rooms.append(room)

        if role and role in ("admin", "administrator"):
            rooms.append("admin")
        if isinstance(roles, list) and any(
            r.lower() in ("admin", "administrator") for r in roles
        ):
            if "admin" not in rooms:
                rooms.append("admin")

        permissions = user.get("permissions", [])
        if isinstance(permissions, list):
            for perm in permissions:
                rooms.append(f"perm:{perm}")

        rooms.append("all")

        return rooms
