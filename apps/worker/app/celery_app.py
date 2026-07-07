import logging

from celery import Celery
from celery.signals import after_setup_logger, after_setup_task_logger

from app.config import settings

logger = logging.getLogger(__name__)


def create_app() -> Celery:
    app = Celery(
        "homelab_worker",
        broker=settings.REDIS_URL,
        backend=settings.REDIS_URL,
    )

    app.conf.update(
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
        timezone="UTC",
        enable_utc=True,
        task_track_started=True,
        task_acks_late=True,
        worker_prefetch_multiplier=1,
        worker_max_tasks_per_child=1000,
        task_soft_time_limit=300,
        task_time_limit=600,
        result_expires=86400,
        beat_scheduler="celery.beat.PersistentScheduler",
        beat_schedule_filename="/var/run/celery/beat-schedule",
    )

    app.autodiscover_tasks(["app.tasks"])

    return app


celery_app = create_app()


@after_setup_logger.connect
def setup_loggers(logger, *args, **kwargs):
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(settings.LOG_LEVEL)


@after_setup_task_logger.connect
def setup_task_loggers(logger, *args, **kwargs):
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(settings.LOG_LEVEL)
