import hashlib
import time
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import JoinRequest, Notification, TravelPlan, TripPhoto, User
from app.schemas import NotificationPublic, TripPhotoCreate, TripPhotoPublic

router = APIRouter(tags=["community"])


def _cloudinary_signature(params: dict[str, str], api_secret: str) -> str:
    serialized = "&".join(f"{key}={value}" for key, value in sorted(params.items()))
    return hashlib.sha1(f"{serialized}{api_secret}".encode()).hexdigest()


@router.get("/notifications", response_model=list[NotificationPublic])
def notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
    ).all()


@router.post("/notifications/{notification_id}/read", response_model=NotificationPublic)
def mark_notification_read(
    notification_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notification = db.get(Notification, notification_id)
    if not notification or notification.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found.")
    notification.read_at = datetime.now(UTC)
    db.commit()
    db.refresh(notification)
    return notification


@router.get("/trip-photos", response_model=list[TripPhotoPublic])
def list_trip_photos(
    plan_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    query = select(TripPhoto).order_by(TripPhoto.created_at.desc())
    if plan_id is not None:
        query = query.where(TripPhoto.plan_id == plan_id)
    return db.scalars(query.limit(100)).all()


@router.post("/trip-photos", response_model=TripPhotoPublic, status_code=status.HTTP_201_CREATED)
def add_trip_photo(
    payload: TripPhotoCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.plan_id is not None:
        plan = db.get(TravelPlan, payload.plan_id)
        if plan is None:
            raise HTTPException(status_code=404, detail="Travel plan not found.")
        is_accepted_guest = db.scalar(
            select(JoinRequest.id).where(
                JoinRequest.plan_id == plan.id,
                JoinRequest.requester_id == user.id,
                JoinRequest.status == "accepted",
            )
        )
        if plan.owner_id != user.id and is_accepted_guest is None:
            raise HTTPException(
                status_code=403, detail="Only trip participants can share trip photos."
            )
    photo = TripPhoto(owner_id=user.id, **payload.model_dump())
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo


@router.get("/integrations/cloudinary/config")
def cloudinary_config(user: User = Depends(get_current_user)):
    del user
    settings = get_settings()
    if not all(
        (
            settings.cloudinary_cloud_name,
            settings.cloudinary_api_key,
            settings.cloudinary_api_secret,
        )
    ):
        raise HTTPException(status_code=503, detail="Photo uploads are not configured yet.")
    timestamp = int(time.time())
    signature = _cloudinary_signature(
        {"folder": "travel-buddy", "timestamp": str(timestamp)},
        settings.cloudinary_api_secret,
    )
    return {
        "cloud_name": settings.cloudinary_cloud_name,
        "api_key": settings.cloudinary_api_key,
        "timestamp": timestamp,
        "signature": signature,
        "folder": "travel-buddy",
    }
