import asyncio
import logging
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app import config
from app.db import SessionLocal
from app.http_client import make_client
from app.models import ProcessedJob, Ticket

logger = logging.getLogger(__name__)

ESCALATION_INTERVAL_SECONDS = 300


def send_assignment_email(ticket_id: int, assignee_email: str, title: str) -> None:
    msg = EmailMessage()
    msg["From"] = config.MAIL_FROM
    msg["To"] = assignee_email
    msg["Subject"] = f"Ticket #{ticket_id} assigned to you"
    msg.set_content(f"You have been assigned: {title}")
    with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=10) as server:
        server.starttls()
        if config.SMTP_USER:
            server.login(config.SMTP_USER, config.SMTP_PASSWORD)
        server.send_message(msg)


def escalate_overdue_tickets() -> int:
    now = datetime.now(timezone.utc)
    escalated = 0
    with SessionLocal() as db, make_client() as client:
        overdue = db.scalars(
            select(Ticket).where(
                Ticket.due_at < now,
                Ticket.status.in_(("open", "in_progress")),
                Ticket.priority != "urgent",
            )
        ).all()
        for ticket in overdue:
            key = f"escalate:{ticket.id}:{now.date().isoformat()}"
            result = db.execute(
                pg_insert(ProcessedJob).values(job_key=key).on_conflict_do_nothing(index_elements=["job_key"])
            )
            if result.rowcount == 0:
                continue
            ticket.priority = "urgent"
            if config.PAGER_URL:
                client.post(config.PAGER_URL, json={"ticket_id": ticket.id, "title": ticket.title})
            escalated += 1
        db.commit()
    return escalated


async def escalation_loop() -> None:
    while True:
        try:
            count = await asyncio.to_thread(escalate_overdue_tickets)
            logger.info("escalation pass finished escalated=%s", count)
        except Exception:
            logger.exception("escalation pass failed")
        await asyncio.sleep(ESCALATION_INTERVAL_SECONDS)
