from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.activity import record_activity
from app.database import get_db
from app.dependencies import require_admin
from app.models import AuditLog, TravelPlan, User
from app.schemas import ActivityPublic

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/overview")
def overview(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    return {
        "users": db.scalar(select(func.count()).select_from(User)) or 0,
        "travel_plans": db.scalar(select(func.count()).select_from(TravelPlan)) or 0,
    }


@router.get("/activity", response_model=list[ActivityPublic])
def activity(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    return db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100)).all()


@router.get("/users")
def users(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    return [
        {"id": user.id, "full_name": user.full_name, "email": user.email, "role": user.role}
        for user in db.scalars(select(User).order_by(User.created_at.desc()).limit(100)).all()
    ]


@router.patch("/users/{user_id}/role")
def update_role(
    user_id: int,
    role: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if role not in ("user", "admin"):
        raise HTTPException(status_code=422, detail="Role must be user or admin.")
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id and role != "admin":
        raise HTTPException(status_code=400, detail="You cannot remove your own admin role.")
    target.role = role
    record_activity(
        db,
        admin.id,
        "user.role_updated",
        "user",
        target.id,
        f"Changed {target.email}'s role to {role}.",
    )
    db.commit()
    return {"id": target.id, "role": target.role}


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own admin account.")
    record_activity(
        db, admin.id, "user.deleted", "user", target.id, f"Removed user {target.email}."
    )
    db.delete(target)
    db.commit()


@router.get("/travel-plans")
def all_plans(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    plans = db.scalars(select(TravelPlan).order_by(TravelPlan.created_at.desc()).limit(100)).all()
    return [
        {"id": p.id, "owner_id": p.owner_id, "destination": p.destination, "status": p.status}
        for p in plans
    ]
