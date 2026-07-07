from __future__ import annotations

from typing import List, Optional

from pydantic import field_validator, Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "HomelabOS API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://homelab:homelab@localhost:5432/homelab",
        validation_alias="DATABASE_URL",
    )
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 10
    DATABASE_ECHO: bool = False

    REDIS_URL: str = Field(
        default="redis://localhost:6379/0", validation_alias="REDIS_URL"
    )

    SECRET_KEY: str = Field(
        default="change-me-in-production", validation_alias="SECRET_KEY"
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    CORS_ORIGINS: str = Field(default="*", validation_alias="CORS_ORIGINS")

    @field_validator("CORS_ORIGINS")
    @classmethod
    def parse_cors_origins(cls, v: str) -> List[str]:
        if v == "*":
            return ["*"]
        return [origin.strip() for origin in v.split(",") if origin.strip()]

    ENVIRONMENT: str = Field(default="development", validation_alias="ENVIRONMENT")
    LOG_LEVEL: str = Field(default="INFO", validation_alias="LOG_LEVEL")

    METRICS_ENABLED: bool = True
    METRICS_PREFIX: str = "homelab_"

    OAuth_GITHUB_CLIENT_ID: Optional[str] = Field(default=None)
    OAuth_GITHUB_CLIENT_SECRET: Optional[str] = Field(default=None)
    OAuth_GOOGLE_CLIENT_ID: Optional[str] = Field(default=None)
    OAuth_GOOGLE_CLIENT_SECRET: Optional[str] = Field(default=None)
    OAuth_DISCORD_CLIENT_ID: Optional[str] = Field(default=None)
    OAuth_DISCORD_CLIENT_SECRET: Optional[str] = Field(default=None)
    OAuth_REDIRECT_BASE_URL: str = Field(
        default="http://localhost:8000/api/v1/auth/oauth"
    )

    DOCKER_HOST: Optional[str] = Field(default=None)
    DOCKER_TLS_VERIFY: bool = False
    DOCKER_CERT_PATH: Optional[str] = Field(default=None)

    STORAGE_PATH: str = "/data/storage"
    BACKUP_PATH: str = "/data/backups"

    GPU_ENABLED: bool = False
    TEMPERATURE_ENABLED: bool = False

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
