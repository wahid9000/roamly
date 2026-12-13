from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.activity import record_activity
from app.database import get_db
from app.dependencies import get_current_user
from app.models import JoinRequest, Notification, TravelPlan, User
from app.schemas import (
    JoinRequestCreate,
    JoinRequestPublic,
    JoinRequestStatusUpdate,
    JoinRequestWithPlanPublic,
    TravelPlanCreate,
    TravelPlanUpdate,
)
from app.serializers import plan_public

router = APIRouter(prefix="/travel-plans", tags=["travel plans"])


def plan_query(db: Session, plan_id: int) -> TravelPlan | None:
    return db.scalar(
        select(TravelPlan).options(selectinload(TravelPlan.owner)).where(TravelPlan.id == plan_id)
    )


@router.get("")
def list_plans(
    destination: str | None = Query(default=None, max_length=160),
    interest: str | None = Query(default=None, max_length=80),
    travel_type: str | None = Query(default=None, pattern="^(solo|family|friends)$"),
    starts_after: date | None = None,
    ends_before: date | None = None,
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    destination = destination.strip() if destination and destination.strip() else None
    interest = interest.strip() if interest and interest.strip() else None
    if starts_after and ends_before and ends_before < starts_after:
        raise HTTPException(
            status_code=422,
            detail="Returning before date must be on or after leaving date.",
        )
    query = (
        select(TravelPlan)
        .options(selectinload(TravelPlan.owner))
        .where(TravelPlan.status == "upcoming")
    )
    if destination:
        query = query.where(
            or_(
                TravelPlan.destination.ilike(f"%{destination}%"),
                TravelPlan.country.ilike(f"%{destination}%"),
            )
        )
    if interest:
        query = query.where(TravelPlan.interests.ilike(f"%{interest}%"))
    if travel_type:
        query = query.where(TravelPlan.travel_type == travel_type)
    if starts_after:
        query = query.where(TravelPlan.starts_on >= starts_after)
    if ends_before:
        query = query.where(TravelPlan.ends_on <= ends_before)
    plans = db.scalars(
        query.order_by(TravelPlan.starts_on).offset(offset).limit(min(limit, 100))
    ).all()
    return [plan_public(plan) for plan in plans]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_plan(
    payload: TravelPlanCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = TravelPlan(
        **payload.model_dump(exclude={"interests"}),
        interests=",".join(payload.interests),
        owner_id=user.id,
    )
    db.add(plan)
    db.flush()
    record_activity(
        db,
        user.id,
        "travel_plan.created",
        "travel_plan",
        plan.id,
        f"{user.full_name} shared a trip to {plan.destination}.",
    )
    db.commit()
    return plan_public(plan_query(db, plan.id))


@router.get("/me")
def my_plans(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plans = db.scalars(
        select(TravelPlan)
        .options(selectinload(TravelPlan.owner))
        .where(TravelPlan.owner_id == user.id)
        .order_by(TravelPlan.starts_on.desc())
    ).all()
    return [plan_public(plan) for plan in plans]


@router.get("/me/join-requests", response_model=list[JoinRequestWithPlanPublic])
def my_join_requests(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    requests = db.scalars(
        select(JoinRequest)
        .options(selectinload(JoinRequest.plan).selectinload(TravelPlan.owner))
        .where(JoinRequest.requester_id == user.id)
        .order_by(JoinRequest.created_at.desc())
        .limit(100)
    ).all()
    return [
        {
            "id": request.id,
            "plan_id": request.plan_id,
            "requester_id": request.requester_id,
            "message": request.message,
            "status": request.status,
            "created_at": request.created_at,
            "plan": plan_public(request.plan),
        }
        for request in requests
    ]


@router.get("/{plan_id}")
def get_plan(plan_id: int, db: Session = Depends(get_db)):
    plan = plan_query(db, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found.")
    return plan_public(plan)


@router.patch("/{plan_id}")
def update_plan(
    plan_id: int,
    payload: TravelPlanUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = plan_query(db, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found.")
    if plan.owner_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only edit your own travel plans.")
    fields = payload.model_dump(exclude={"interests"})
    fields["interests"] = ",".join(payload.interests)
    for key, value in fields.items():
        setattr(plan, key, value)
    record_activity(
        db,
        user.id,
        "travel_plan.updated",
        "travel_plan",
        plan.id,
        f"{user.full_name} updated a trip to {plan.destination}.",
    )
    db.commit()
    return plan_public(plan_query(db, plan_id))


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(
    plan_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(TravelPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found.")
    if plan.owner_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only delete your own travel plans.")
    record_activity(
        db,
        user.id,
        "travel_plan.deleted",
        "travel_plan",
        plan.id,
        f"{user.full_name} removed a trip to {plan.destination}.",
    )
    db.delete(plan)
    db.commit()


@router.post("/{plan_id}/join-requests", response_model=JoinRequestPublic, status_code=201)
def request_to_join(
    plan_id: int,
    payload: JoinRequestCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(TravelPlan, plan_id)
    if not plan or plan.status != "upcoming":
        raise HTTPException(status_code=404, detail="Upcoming travel plan not found.")
    if plan.owner_id == user.id:
        raise HTTPException(status_code=400, detail="You cannot request to join your own plan.")
    duplicate = db.scalar(
        select(JoinRequest).where(
            JoinRequest.plan_id == plan_id, JoinRequest.requester_id == user.id
        )
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="You already requested to join this plan.")
    request = JoinRequest(plan_id=plan_id, requester_id=user.id, message=payload.message)
    db.add(request)
    db.flush()
    db.add(
        Notification(
            user_id=plan.owner_id,
            message=f"{user.full_name} requested to join your trip.",
            link="/dashboard",
        )
    )
    record_activity(
        db,
        user.id,
        "join_request.created",
        "join_request",
        request.id,
        f"{user.full_name} requested to join a trip to {plan.destination}.",
    )
    db.commit()
    db.refresh(request)
    return request


@router.get("/{plan_id}/join-requests", response_model=list[JoinRequestPublic])
def list_join_requests(
    plan_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(TravelPlan, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Travel plan not found.")
    if user.id != plan.owner_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the trip host can view join requests.")
    return db.scalars(
        select(JoinRequest)
        .where(JoinRequest.plan_id == plan_id)
        .order_by(JoinRequest.created_at.desc())
    ).all()


@router.patch("/{plan_id}/join-requests/{request_id}", response_model=JoinRequestPublic)
def respond_to_request(
    plan_id: int,
    request_id: int,
    payload: JoinRequestStatusUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(TravelPlan, plan_id)
    join_request = db.get(JoinRequest, request_id)
    if not plan or not join_request or join_request.plan_id != plan_id:
        raise HTTPException(status_code=404, detail="Join request not found.")
    if user.id != plan.owner_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the trip host can respond to requests.")
    join_request.status = payload.status
    record_activity(
        db,
        user.id,
        f"join_request.{payload.status}",
        "join_request",
        join_request.id,
        f"{user.full_name} {payload.status} a request for {plan.destination}.",
    )
    db.add(
        Notification(
            user_id=join_request.requester_id,
            message=f"Your request to join {plan.destination} was {payload.status}.",
            link=f"/travel-plans/{plan.id}",
        )
    )
    db.commit()
    db.refresh(join_request)
    return join_request
