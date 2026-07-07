import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from app.config import settings

logger = logging.getLogger(__name__)

engine = create_async_engine(
    settings.DATABASE_URL,
    poolclass=NullPool,
    echo=False,
    connect_args={
        "ssl": "require" if settings.ENVIRONMENT == "production" else "disable",
    },
)

SessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


@asynccontextmanager
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    session = SessionLocal()
    try:
        yield session
        await session.commit()
    except Exception:
        await session.rollback()
        raise
    finally:
        await session.close()


async def check_connection() -> bool:
    try:
        async with SessionLocal() as session:
            await session.execute("SELECT 1")
        return True
    except Exception as exc:
        logger.error("Database connection check failed: %s", exc)
        return False


async def init_db():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(
                lambda sync_conn: sync_conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS metrics (
                        id SERIAL PRIMARY KEY,
                        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        type VARCHAR(50) NOT NULL,
                        data JSONB NOT NULL
                    );
                    CREATE INDEX IF NOT EXISTS idx_metrics_timestamp ON metrics (timestamp);
                    CREATE INDEX IF NOT EXISTS idx_metrics_type ON metrics (type);

                    CREATE TABLE IF NOT EXISTS alerts (
                        id SERIAL PRIMARY KEY,
                        rule_id INTEGER REFERENCES alert_rules(id),
                        name VARCHAR(255) NOT NULL,
                        message TEXT,
                        severity VARCHAR(20) DEFAULT 'warning',
                        status VARCHAR(20) DEFAULT 'triggered',
                        triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        resolved_at TIMESTAMPTZ,
                        resolution_note TEXT,
                        metric_value FLOAT,
                        metric_timestamp TIMESTAMPTZ,
                        data JSONB,
                        notifications_sent BOOLEAN DEFAULT false,
                        notified_at TIMESTAMPTZ
                    );
                    CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts (status);
                    CREATE INDEX IF NOT EXISTS idx_alerts_rule_id ON alerts (rule_id);

                    CREATE TABLE IF NOT EXISTS alert_rules (
                        id SERIAL PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        metric_type VARCHAR(50) NOT NULL,
                        field VARCHAR(255),
                        condition VARCHAR(10) NOT NULL,
                        threshold FLOAT NOT NULL,
                        severity VARCHAR(20) DEFAULT 'warning',
                        enabled BOOLEAN DEFAULT true,
                        created_at TIMESTAMPTZ DEFAULT NOW(),
                        updated_at TIMESTAMPTZ DEFAULT NOW()
                    );

                    CREATE TABLE IF NOT EXISTS backups (
                        id SERIAL PRIMARY KEY,
                        filename VARCHAR(255) NOT NULL,
                        filepath TEXT NOT NULL,
                        size_bytes BIGINT DEFAULT 0,
                        type VARCHAR(20) NOT NULL,
                        volume_name VARCHAR(255),
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        restored_at TIMESTAMPTZ
                    );
                    CREATE INDEX IF NOT EXISTS idx_backups_type ON backups (type);

                    CREATE TABLE IF NOT EXISTS notifications (
                        id SERIAL PRIMARY KEY,
                        channel VARCHAR(20) NOT NULL,
                        recipient TEXT,
                        subject VARCHAR(255),
                        body TEXT,
                        status VARCHAR(20) DEFAULT 'pending',
                        created_at TIMESTAMPTZ DEFAULT NOW(),
                        sent_at TIMESTAMPTZ
                    );

                    CREATE TABLE IF NOT EXISTS notification_channels (
                        id SERIAL PRIMARY KEY,
                        type VARCHAR(20) NOT NULL,
                        name VARCHAR(255),
                        config JSONB NOT NULL,
                        enabled BOOLEAN DEFAULT true,
                        created_at TIMESTAMPTZ DEFAULT NOW()
                    );
                    """
                )
            )
        logger.info("Database tables initialized")
    except Exception as exc:
        logger.warning("Database initialization skipped (may already exist): %s", exc)
