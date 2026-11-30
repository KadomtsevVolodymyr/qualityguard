import logging

import requests

from app import config

logger = logging.getLogger(__name__)


def post_status_webhook(ticket_id: int, status: str) -> None:
    if not config.STATUS_WEBHOOK_URL:
        return
    response = requests.post(
        config.STATUS_WEBHOOK_URL,
        json={"ticket_id": ticket_id, "status": status},
    )
    if response.status_code >= 400:
        logger.warning("status webhook rejected ticket=%s code=%s", ticket_id, response.status_code)
