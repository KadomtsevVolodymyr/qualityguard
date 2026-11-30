from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user, require_role
from app.models import Ticket, User
from app.repository import paginate
from app.schemas import Page, RoleUpdate, UserOut

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=Page[UserOut], dependencies=[Depends(require_role("admin"))])
def list_users(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> Page[UserOut]:
    rows, total = paginate(db, select(User).order_by(User.id), page, size)
    return Page[UserOut](items=[UserOut.model_validate(u) for u in rows], page=page, size=size, total=total)


@router.put("/users/{user_id}/role", response_model=UserOut)
def set_user_role(user_id: int, body: RoleUpdate, db: Session = Depends(get_db), _: User = Depends(get_current_user)) -> User:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    target.role = body.role
    db.commit()
    return target


@router.delete("/tickets/{ticket_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_role("admin"))])
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)) -> None:
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ticket not found")
    db.delete(ticket)
    db.commit()
