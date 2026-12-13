from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.activity import record_activity
from app.database import get_db
from app.dependencies import get_current_user
from app.models import JoinRequest, Review, TravelPlan, User
from app.schemas import ReviewCreate, ReviewUpdate

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = db.get(TravelPlan, payload.plan_id)
    if not plan or plan.status != "completed":
        raise HTTPException(
            status_code=400, detail="Reviews are available after a trip is completed."
        )
    if user.id == payload.reviewee_id:
        raise HTTPException(status_code=400, detail="You cannot review yourself.")
    accepted_participant = db.scalar(
        select(JoinRequest.id).where(
            JoinRequest.plan_id == plan.id,
            JoinRequest.requester_id == user.id,
            JoinRequest.status == "accepted",
        )
    )
    if user.id != plan.owner_id and accepted_participant is None:
        raise HTTPException(status_code=403, detail="Only trip participants can leave a review.")
    if payload.reviewee_id != plan.owner_id:
        reviewee_participant = db.scalar(
            select(JoinRequest.id).where(
                JoinRequest.plan_id == plan.id,
                JoinRequest.requester_id == payload.reviewee_id,
                JoinRequest.status == "accepted",
            )
        )
        if reviewee_participant is None:
            raise HTTPException(
                status_code=400, detail="The review must be for a trip participant."
            )
    if db.get(User, payload.reviewee_id) is None:
        raise HTTPException(status_code=404, detail="Traveler not found.")
    duplicate = db.scalar(
        select(Review).where(
            Review.reviewer_id == user.id,
            Review.reviewee_id == payload.reviewee_id,
            Review.plan_id == payload.plan_id,
        )
    )
    if duplicate:
        raise HTTPException(
            status_code=409, detail="You have already reviewed this traveler for this trip."
        )
    review = Review(reviewer_id=user.id, **payload.model_dump())
    db.add(review)
    db.flush()
    record_activity(
        db,
        user.id,
        "review.created",
        "review",
        review.id,
        f"{user.full_name} reviewed a travel companion.",
    )
    db.commit()
    db.refresh(review)
    return review


@router.patch("/{review_id}")
def update_review(
    review_id: int,
    payload: ReviewUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")
    if review.reviewer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only edit reviews you wrote.")
    for key, value in payload.model_dump().items():
        setattr(review, key, value)
    record_activity(
        db, user.id, "review.updated", "review", review.id, f"{user.full_name} updated a review."
    )
    db.commit()
    db.refresh(review)
    return review


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")
    if review.reviewer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only delete reviews you wrote.")
    record_activity(
        db, user.id, "review.deleted", "review", review.id, f"{user.full_name} removed a review."
    )
    db.delete(review)
    db.commit()
