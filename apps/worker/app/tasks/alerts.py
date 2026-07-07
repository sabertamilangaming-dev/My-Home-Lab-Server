import json
import logging
from datetime import datetime, timedelta, timezone

from app.celery_app import celery_app
from app.config import settings
from app.database import SessionLocal

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, soft_time_limit=60)
def evaluate_alert_rules(self):
    logger.info("Evaluating alert rules against current metrics")
    try:

        async def evaluate():
            async with SessionLocal() as session:
                rules_result = await session.execute(
                    "SELECT * FROM alert_rules WHERE enabled = true"
                )
                rules = rules_result.fetchall()

                if not rules:
                    return {"rules_evaluated": 0, "alerts_triggered": 0}

                metrics_result = await session.execute(
                    "SELECT * FROM metrics WHERE timestamp > NOW() - INTERVAL '5 minutes' ORDER BY timestamp DESC"
                )
                recent_metrics = metrics_result.fetchall()

                triggered = []
                for rule in rules:
                    for metric in recent_metrics:
                        if metric["type"] != rule.get("metric_type"):
                            continue

                        matched = False
                        condition = rule["condition"]
                        threshold = rule["threshold"]
                        field = rule.get("field", "")

                        metric_data = metric["data"]
                        if field:
                            actual = _get_nested_value(metric_data, field)
                        else:
                            actual = metric_data

                        severity = rule.get("severity", "warning")

                        if actual is not None:
                            if condition == "gt" and actual > threshold:
                                matched = True
                            elif condition == "lt" and actual < threshold:
                                matched = True
                            elif condition == "gte" and actual >= threshold:
                                matched = True
                            elif condition == "lte" and actual <= threshold:
                                matched = True
                            elif condition == "eq" and actual == threshold:
                                matched = True

                        if matched:
                            existing = await session.execute(
                                """SELECT id FROM alerts
                                   WHERE rule_id = :rid AND resolved_at IS NULL
                                   LIMIT 1""",
                                {"rid": rule["id"]},
                            )
                            if not existing.fetchone():
                                alert = {
                                    "rule_id": rule["id"],
                                    "name": rule["name"],
                                    "message": _format_alert_message(
                                        rule, actual, metric["timestamp"]
                                    ),
                                    "severity": severity,
                                    "status": "triggered",
                                    "triggered_at": datetime.now(timezone.utc),
                                    "metric_value": actual,
                                    "metric_timestamp": metric["timestamp"],
                                    "data": json.dumps(
                                        {
                                            "condition": condition,
                                            "threshold": threshold,
                                            "actual": actual,
                                            "field": field,
                                        }
                                    ),
                                }
                                await session.execute(
                                    """INSERT INTO alerts (rule_id, name, message, severity, status, triggered_at, metric_value, metric_timestamp, data)
                                       VALUES (:rule_id, :name, :message, :severity, :status, :triggered_at, :metric_value, :metric_timestamp, :data)""",
                                    alert,
                                )
                                triggered.append(rule["name"])

                await session.commit()
                return {
                    "rules_evaluated": len(rules),
                    "alerts_triggered": len(triggered),
                    "triggered_rules": triggered,
                }

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                result = asyncio.ensure_future(evaluate())
                result = asyncio.run(evaluate())
            else:
                result = loop.run_until_complete(evaluate())
        except RuntimeError:
            result = asyncio.run(evaluate())

        if result["alerts_triggered"] > 0:
            logger.warning(
                "Triggered %d alerts from %d rules",
                result["alerts_triggered"],
                result["rules_evaluated"],
            )
        else:
            logger.debug(
                "Evaluated %d rules, no alerts triggered", result["rules_evaluated"]
            )

        return result

    except Exception as exc:
        logger.error("Failed to evaluate alert rules: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, soft_time_limit=60)
def resolve_stale_alerts(self):
    logger.info("Resolving stale alerts")
    try:
        cutoff = datetime.now(timezone.utc) - timedelta(
            minutes=settings.STALE_ALERT_RESOLUTION_MINUTES
        )

        async def resolve():
            async with SessionLocal() as session:
                result = await session.execute(
                    """UPDATE alerts
                       SET status = 'resolved', resolved_at = NOW(), resolution_note = 'Auto-resolved: stale'
                       WHERE status = 'triggered' AND triggered_at < :cutoff""",
                    {"cutoff": cutoff},
                )
                await session.commit()
                return result.rowcount

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                count = asyncio.ensure_future(resolve())
                count = asyncio.run(resolve())
            else:
                count = loop.run_until_complete(resolve())
        except RuntimeError:
            count = asyncio.run(resolve())

        if count > 0:
            logger.info("Resolved %d stale alerts", count)
        return {"resolved": count}

    except Exception as exc:
        logger.error("Failed to resolve stale alerts: %s", exc)
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=30)
def send_alert_notifications(self, alert_id: str):
    logger.info("Sending notifications for alert %s", alert_id)
    try:
        from app.tasks.notifications import process_alert

        process_alert.delay(alert_id)
        return {"alert_id": alert_id, "status": "queued"}
    except Exception as exc:
        logger.error("Failed to queue alert notifications for %s: %s", alert_id, exc)
        raise self.retry(exc=exc, countdown=30)


def _get_nested_value(data, field_path):
    parts = field_path.split(".")
    current = data
    for part in parts:
        if isinstance(current, dict):
            current = current.get(part)
        elif isinstance(current, list):
            try:
                idx = int(part)
                current = current[idx] if 0 <= idx < len(current) else None
            except (ValueError, IndexError):
                return None
        else:
            return None
        if current is None:
            return None
    return current


def _format_alert_message(rule, actual_value, metric_timestamp):
    condition_map = {
        "gt": "above",
        "lt": "below",
        "gte": "above or equal to",
        "lte": "below or equal to",
        "eq": "equal to",
    }
    cond_str = condition_map.get(rule["condition"], rule["condition"])
    return (
        f"Alert: {rule['name']} - Value {actual_value} is {cond_str} "
        f"threshold {rule['threshold']} (at {metric_timestamp})"
    )
