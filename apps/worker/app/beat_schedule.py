from celery.schedules import crontab

beat_schedule = {
    "collect-system-metrics": {
        "task": "app.tasks.monitoring.collect_system_metrics",
        "schedule": 30.0,
        "options": {"expires": 25},
    },
    "collect-docker-metrics": {
        "task": "app.tasks.monitoring.collect_docker_metrics",
        "schedule": 30.0,
        "options": {"expires": 25},
    },
    "evaluate-alert-rules": {
        "task": "app.tasks.alerts.evaluate_alert_rules",
        "schedule": 60.0,
        "options": {"expires": 50},
    },
    "resolve-stale-alerts": {
        "task": "app.tasks.alerts.resolve_stale_alerts",
        "schedule": 300.0,
        "options": {"expires": 280},
    },
    "cleanup-old-metrics": {
        "task": "app.tasks.monitoring.cleanup_old_metrics",
        "schedule": crontab(minute=0, hour=0),
        "options": {"expires": 3600},
    },
    "cleanup-logs": {
        "task": "app.tasks.maintenance.cleanup_logs",
        "schedule": crontab(minute=0, hour=2),
        "options": {"expires": 3600},
    },
    "database-vacuum": {
        "task": "app.tasks.maintenance.database_vacuum",
        "schedule": crontab(minute=0, hour=3, day_of_week=0),
        "options": {"expires": 7200},
    },
    "optimize-indices": {
        "task": "app.tasks.maintenance.optimize_indices",
        "schedule": crontab(minute=30, hour=3, day_of_week=0),
        "options": {"expires": 7200},
    },
    "check-disk-smart": {
        "task": "app.tasks.monitoring.check_disk_smart",
        "schedule": crontab(minute=0, hour="*/6"),
        "options": {"expires": 3600},
    },
    "cleanup-old-backups": {
        "task": "app.tasks.backup.cleanup_old_backups",
        "schedule": crontab(minute=0, hour=4),
        "options": {"expires": 7200},
    },
    "restart-unhealthy-containers": {
        "task": "app.tasks.docker.restart_unhealthy_containers",
        "schedule": 120.0,
        "options": {"expires": 100},
    },
    "health-check": {
        "task": "app.tasks.maintenance.health_check",
        "schedule": 300.0,
        "options": {"expires": 280},
    },
    "cleanup-metrics-high-freq": {
        "task": "app.tasks.maintenance.cleanup_metrics",
        "schedule": 3600.0,
        "options": {"expires": 1800},
    },
}
