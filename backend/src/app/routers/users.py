from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Review, TravelPlan, User
from app.schemas import ReviewPublic, UserUpdate
from app.serializers import user_public

router = APIRouter(prefix="/users", tags=["users"])


@router.get("")
def list_users(
    q: str | None = Query(default=None, max_length=120),
    interest: str | None = Query(default=None, max_length=80),
    location: str | None = Query(default=None, max_length=160),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    q = q.strip() if q and q.strip() else None
    interest = interest.strip() if interest and interest.strip() else None
    location = location.strip() if location and location.strip() else None
    query = select(User).options(selectinload(User.reviews_received)).where(User.role == "user")
    if q:
        query = query.where(
            or_(User.full_name.ilike(f"%{q}%"), User.current_location.ilike(f"%{q}%"))
        )
    if interest:
        query = query.where(User.interests.ilike(f"%{interest}%"))
    if location:
        query = query.where(User.current_location.ilike(f"%{location}%"))
    users = db.scalars(
        query.order_by(User.created_at.desc()).offset(offset).limit(min(limit, 100))
    ).all()
    return [user_public(user) for user in users]


@router.get("/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.scalar(
        select(User).options(selectinload(User.reviews_received)).where(User.id == user_id)
    )
    if not user:
        raise HTTPException(status_code=404, detail="Traveler not found.")
    return user_public(user)


@router.patch("/me")
def update_me(
    payload: UserUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fields = payload.model_dump(exclude_unset=True)
    latitude = fields.get("latitude", user.latitude)
    longitude = fields.get("longitude", user.longitude)
    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=422,
            detail="Latitude and longitude must be provided together or both cleared.",
        )
    for key in ("interests", "visited_countries"):
        if key in fields:
            fields[key] = ",".join(value.strip() for value in fields[key] if value.strip())
    for key, value in fields.items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return user_public(user)


@router.get("/{user_id}/reviews", response_model=list[ReviewPublic])
def user_reviews(user_id: int, db: Session = Depends(get_db)):
    if db.get(User, user_id) is None:
        raise HTTPException(status_code=404, detail="Traveler not found.")
    reviews = db.scalars(
        select(Review)
        .options(selectinload(Review.reviewer))
        .where(Review.reviewee_id == user_id)
        .order_by(Review.created_at.desc())
        .limit(50)
    ).all()
    return reviews


@router.get("/{user_id}/travel-plans")
def user_plans(user_id: int, db: Session = Depends(get_db)):
    if db.get(User, user_id) is None:
        raise HTTPException(status_code=404, detail="Traveler not found.")
    plans = db.scalars(
        select(TravelPlan)
        .options(selectinload(TravelPlan.owner))
        .where(TravelPlan.owner_id == user_id, TravelPlan.status == "upcoming")
        .order_by(TravelPlan.starts_on)
    ).all()
    from app.serializers import plan_public

    return [plan_public(plan) for plan in plans]
