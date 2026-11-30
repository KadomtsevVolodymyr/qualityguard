from fastapi import HTTPException, status
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.models import Ticket, User

STAFF_ROLES = ("agent", "admin")


def paginate(db: Session, stmt: Select, page: int, size: int):
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    rows = db.scalars(stmt.limit(size).offset((page - 1) * size)).all()
    return rows, total


def get_accessible_ticket(db: Session, ticket_id: int, user: User) -> Ticket:
    ticket = db.scalars(
        select(Ticket).where(
            Ticket.id == ticket_id,
            or_(Ticket.requester_id == user.id, user.role in STAFF_ROLES),
        )
    ).first()
    if ticket is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ticket not found")
    return ticket
