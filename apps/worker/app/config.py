import os
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()


class Settings:
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://redis:6379/0")
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "postgresql+asyncpg://homelab:homelab@postgres:5432/homelab"
    )
    DATABASE_URL_SYNC: str = os.getenv(
        "DATABASE_URL_SYNC", "postgresql://homelab:homelab@postgres:5432/homelab"
    )
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-me-in-production")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

    SOCKET_SERVICE_URL: str = os.getenv(
        "SOCKET_SERVICE_URL", "http://socket-service:5000"
    )

    METRICS_RETENTION_DAYS: int = int(os.getenv("METRICS_RETENTION_DAYS", "90"))
    BACKUP_RETENTION_DAYS: int = int(os.getenv("BACKUP_RETENTION_DAYS", "30"))
    LOG_RETENTION_DAYS: int = int(os.getenv("LOG_RETENTION_DAYS", "14"))

    ALERT_EVALUATION_INTERVAL: int = int(os.getenv("ALERT_EVALUATION_INTERVAL", "60"))
    STALE_ALERT_RESOLUTION_MINUTES: int = int(
        os.getenv("STALE_ALERT_RESOLUTION_MINUTES", "10")
    )

    def __getattr__(self, name):
        return os.getenv(name)


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
