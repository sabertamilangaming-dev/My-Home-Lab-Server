import json
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import httpx

from app.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=30)
def send_notification(self, notification_id: str):
    logger.info("Processing notification %s", notification_id)
    try:
        from app.database import SessionLocal

        async def process():
            async with SessionLocal() as session:
                result = await session.execute(
                    "SELECT * FROM notifications WHERE id = :nid",
                    {"nid": notification_id},
                )
                notification = result.fetchone()
                if not notification:
                    logger.error("Notification %s not found", notification_id)
                    return {"error": "not_found"}

                channel = notification["channel"]
                success = False

                if channel == "email":
                    success = send_email_notification(
                        notification["recipient"],
                        notification["subject"],
                        notification["body"],
                    )
                elif channel == "discord":
                    success = send_discord_notification(
                        notification["recipient"],
                        notification["body"],
                    )
                elif channel == "telegram":
                    success = send_telegram_notification(
                        notification.get("telegram_token"),
                        notification.get("telegram_chat_id"),
                        notification["body"],
                    )
                elif channel == "slack":
                    success = send_slack_notification(
                        notification["recipient"],
                        notification["body"],
                    )
                elif channel == "push":
                    success = send_browser_push(
                        json.loads(notification.get("subscription", "{}")),
                        {
                            "title": notification["subject"],
                            "body": notification["body"],
                        },
                    )

                status = "sent" if success else "failed"
                await session.execute(
                    "UPDATE notifications SET status = :status, sent_at = NOW() WHERE id = :nid",
                    {"status": status, "nid": notification_id},
                )
                await session.commit()

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(process())
            else:
                loop.run_until_complete(process())
        except RuntimeError:
            asyncio.run(process())

        return {"notification_id": notification_id, "status": "sent"}

    except Exception as exc:
        logger.error("Failed to send notification %s: %s", notification_id, exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=30)
def send_email_notification(self, to: str, subject: str, body: str):
    logger.info("Sending email to %s", to)

    smtp_host = settings.get("SMTP_HOST")
    smtp_port = int(settings.get("SMTP_PORT", "587"))
    smtp_user = settings.get("SMTP_USER")
    smtp_password = settings.get("SMTP_PASSWORD")
    smtp_from = settings.get("SMTP_FROM", smtp_user)

    if not all([smtp_host, smtp_user, smtp_password]):
        logger.error("SMTP not configured")
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["From"] = smtp_from
        msg["To"] = to
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "html" if "<html" in body else "plain"))

        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)

        logger.info("Email sent to %s", to)
        return True

    except Exception as exc:
        logger.error("Failed to send email to %s: %s", to, exc)
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=15)
def send_discord_notification(self, webhook_url: str, message: str):
    logger.info("Sending Discord notification")
    try:
        payload = {"content": message, "allowed_mentions": {"parse": []}}
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(webhook_url, json=payload)
            resp.raise_for_status()
        logger.info("Discord notification sent")
        return True
    except Exception as exc:
        logger.error("Failed to send Discord notification: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=15)
def send_telegram_notification(self, token: str, chat_id: str, message: str):
    logger.info("Sending Telegram notification to chat %s", chat_id)
    try:
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        payload = {"chat_id": chat_id, "text": message, "parse_mode": "HTML"}
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(url, json=payload)
            resp.raise_for_status()
        logger.info("Telegram notification sent")
        return True
    except Exception as exc:
        logger.error("Failed to send Telegram notification: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=15)
def send_slack_notification(self, webhook_url: str, message: str):
    logger.info("Sending Slack notification")
    try:
        payload = {
            "blocks": [
                {
                    "type": "section",
                    "text": {"type": "mrkdwn", "text": message},
                }
            ]
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(webhook_url, json=payload)
            resp.raise_for_status()
        logger.info("Slack notification sent")
        return True
    except Exception as exc:
        logger.error("Failed to send Slack notification: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=15)
def send_browser_push(self, subscription: dict, payload: dict):
    logger.info("Sending browser push notification")
    try:
        vapid_private_key = settings.get("VAPID_PRIVATE_KEY")
        vapid_public_key = settings.get("VAPID_PUBLIC_KEY")

        if not all([vapid_private_key, vapid_public_key, subscription.get("endpoint")]):
            logger.warning(
                "Web push not fully configured (missing VAPID keys or endpoint)"
            )
            return False

        try:
            from pywebpush import webpush

            webpush(
                subscription_info=subscription,
                data=json.dumps(payload),
                vapid_private_key=vapid_private_key,
                vapid_claims={
                    "sub": f"mailto:{settings.get('VAPID_CONTACT', 'admin@homelab.local')}",
                },
            )
        except ImportError:
            import httpx

            headers = {
                "Content-Type": "application/octet-stream",
                "TTL": "86400",
            }
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(
                    subscription["endpoint"],
                    content=json.dumps(payload),
                    headers=headers,
                )
                resp.raise_for_status()

        logger.info("Browser push notification sent")
        return True

    except ImportError:
        logger.warning("http_ece not installed, skipping browser push")
        return False
    except Exception as exc:
        logger.error("Failed to send browser push: %s", exc)
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=3, soft_time_limit=30)
def process_alert(self, alert_id: str):
    logger.info("Processing alert %s", alert_id)
    try:
        from app.database import SessionLocal

        async def route_alert():
            async with SessionLocal() as session:
                result = await session.execute(
                    "SELECT * FROM alerts WHERE id = :aid",
                    {"aid": alert_id},
                )
                alert = result.fetchone()
                if not alert:
                    logger.error("Alert %s not found", alert_id)
                    return {"error": "not_found"}

                result = await session.execute(
                    "SELECT * FROM notification_channels WHERE enabled = true"
                )
                channels = result.fetchall()

                notification_results = []
                for channel in channels:
                    try:
                        channel_type = channel["type"]
                        if channel_type == "email":
                            send_email_notification.delay(
                                channel["config"]["to"],
                                f"Alert: {alert['name']}",
                                alert["message"],
                            )
                        elif channel_type == "discord":
                            send_discord_notification.delay(
                                channel["config"]["webhook_url"],
                                alert["message"],
                            )
                        elif channel_type == "telegram":
                            send_telegram_notification.delay(
                                channel["config"]["token"],
                                channel["config"]["chat_id"],
                                alert["message"],
                            )
                        elif channel_type == "slack":
                            send_slack_notification.delay(
                                channel["config"]["webhook_url"],
                                alert["message"],
                            )
                        elif channel_type == "push":
                            send_browser_push.delay(
                                channel["config"]["subscription"],
                                {"title": alert["name"], "body": alert["message"]},
                            )
                        notification_results.append(
                            {"channel": channel_type, "status": "queued"}
                        )
                    except Exception as e:
                        logger.error(
                            "Failed to queue notification for channel %s: %s",
                            channel_type,
                            e,
                        )
                        notification_results.append(
                            {"channel": channel_type, "status": "failed"}
                        )

                await session.execute(
                    "UPDATE alerts SET notifications_sent = true, notified_at = NOW() WHERE id = :aid",
                    {"aid": alert_id},
                )
                await session.commit()

                return {"alert_id": alert_id, "notifications": notification_results}

        import asyncio

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                result = asyncio.ensure_future(route_alert())
                result = asyncio.run(route_alert())
            else:
                result = loop.run_until_complete(route_alert())
        except RuntimeError:
            result = asyncio.run(route_alert())

        return result

    except Exception as exc:
        logger.error("Failed to process alert %s: %s", alert_id, exc)
        raise self.retry(exc=exc, countdown=30)
