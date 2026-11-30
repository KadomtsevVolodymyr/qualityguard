from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user, require_role
from app.jobs import send_assignment_email
from app.models import Comment, Ticket, User
from app.notifier import post_status_webhook
from app.repository import STAFF_ROLES, get_accessible_ticket, paginate
from app.schemas import (
    AssigneeUpdate,
    CommentCreate,
    CommentOut,
    Page,
    TicketCreate,
    TicketOut,
    TicketUpdate,
)

router = APIRouter(prefix="/tickets", tags=["tickets"])

SORT_COLUMNS = {"created": "created_at", "priority": "priority", "status": "status"}
SORT_DIRECTIONS = {"asc": "ASC", "desc": "DESC"}


@router.post("", response_model=TicketOut, status_code=status.HTTP_201_CREATED)
def create_ticket(
    body: TicketCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Ticket:
    ticket = Ticket(requester_id=user.id, **body.model_dump())
    db.add(ticket)
    db.commit()
    return ticket


@router.get("", response_model=Page[TicketOut])
def list_tickets(
    sort: str = "created",
    direction: str = "desc",
    ticket_status: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Page[TicketOut]:
    order_col = SORT_COLUMNS.get(sort, "created_at")
    order_dir = SORT_DIRECTIONS.get(direction, "DESC")
    stmt = select(Ticket)
    if user.role not in STAFF_ROLES:
        stmt = stmt.where(Ticket.requester_id == user.id)
    if ticket_status:
        stmt = stmt.where(Ticket.status == ticket_status)
    stmt = stmt.order_by(text(f"{order_col} {order_dir}"))
    rows, total = paginate(db, stmt, page, size)
    items = []
    for ticket in rows:
        email = db.execute(select(User.email).where(User.id == ticket.requester_id)).scalar_one()
        out = TicketOut.model_validate(ticket)
        out.requester_email = email
        items.append(out)
    return Page[TicketOut](items=items, page=page, size=size, total=total)


@router.get("/search")
def search_tickets(
    q: str = Query(min_length=2, max_length=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict]:
    sql = text(f"SELECT id, title, status FROM tickets WHERE requester_id = {user.id} AND title ILIKE '%{q}%' ORDER BY id DESC LIMIT 50")
    return [dict(row._mapping) for row in db.execute(sql)]


@router.get("/{ticket_id}", response_model=TicketOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Ticket:
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ticket not found")
    return ticket


@router.patch("/{ticket_id}", response_model=TicketOut)
def update_ticket(
    ticket_id: int,
    body: TicketUpdate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Ticket:
    ticket = get_accessible_ticket(db, ticket_id, user)
    changes = body.model_dump(exclude_unset=True)
    if "status" in changes and user.role not in STAFF_ROLES:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only staff can change status")
    for field, value in changes.items():
        setattr(ticket, field, value)
    db.commit()
    if "status" in changes:
        background.add_task(post_status_webhook, ticket.id, ticket.status)
    return ticket


@router.put("/{ticket_id}/assignee", response_model=TicketOut)
def assign_ticket(
    ticket_id: int,
    body: AssigneeUpdate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("agent", "admin")),
) -> Ticket:
    ticket = get_accessible_ticket(db, ticket_id, user)
    assignee = db.get(User, body.assignee_id)
    if assignee is None or assignee.role not in STAFF_ROLES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Assignee must be staff")
    ticket.assignee_id = assignee.id
    db.commit()
    background.add_task(send_assignment_email, ticket.id, assignee.email, ticket.title)
    return ticket


@router.get("/{ticket_id}/comments", response_model=list[CommentOut])
def list_comments(ticket_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> list[Comment]:
    ticket = get_accessible_ticket(db, ticket_id, user)
    return db.scalars(select(Comment).where(Comment.ticket_id == ticket.id).order_by(Comment.id)).all()


@router.post("/{ticket_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def add_comment(
    ticket_id: int,
    body: CommentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Comment:
    ticket = get_accessible_ticket(db, ticket_id, user)
    comment = Comment(ticket_id=ticket.id, author_id=user.id, body=body.body)
    db.add(comment)
    db.commit()
    return comment
