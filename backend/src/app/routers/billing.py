from typing import Literal

import stripe
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import User

router = APIRouter(prefix="/billing", tags=["billing"])


class CheckoutRequest(BaseModel):
    interval: Literal["monthly", "yearly"]


@router.post("/checkout")
def create_checkout(
    payload: CheckoutRequest,
    user: User = Depends(get_current_user),
):
    settings = get_settings()
    price_id = (
        settings.stripe_monthly_price_id
        if payload.interval == "monthly"
        else settings.stripe_yearly_price_id
    )
    if not settings.stripe_secret_key or not price_id:
        raise HTTPException(status_code=503, detail="Subscription checkout is not configured yet.")
    stripe.api_key = settings.stripe_secret_key
    session = stripe.checkout.Session.create(
        mode="subscription",
        customer_email=user.email,
        client_reference_id=str(user.id),
        line_items=[{"price": price_id, "quantity": 1}],
        success_url=settings.stripe_success_url,
        cancel_url=settings.stripe_cancel_url,
        metadata={"user_id": str(user.id), "interval": payload.interval},
    )
    return {"checkout_url": session.url}


def create_verified_badge_checkout(
    user: User = Depends(get_current_user),
):
    settings = get_settings()
    if user.subscription_status != "active":
        raise HTTPException(
            status_code=403, detail="An active subscription is required for verification."
        )
    if not settings.stripe_secret_key or not settings.stripe_verified_badge_price_id:
        raise HTTPException(
            status_code=503, detail="Verified badge checkout is not configured yet."
        )
    stripe.api_key = settings.stripe_secret_key
    session = stripe.checkout.Session.create(
        mode="payment",
        customer_email=user.email,
        client_reference_id=str(user.id),
        line_items=[{"price": settings.stripe_verified_badge_price_id, "quantity": 1}],
        success_url=settings.stripe_success_url,
        cancel_url=settings.stripe_cancel_url,
        metadata={"user_id": str(user.id), "purchase": "verified_badge"},
    )
    return {"checkout_url": session.url}


@router.post("/verified-badge")
def verified_badge_checkout(user: User = Depends(get_current_user)):
    return create_verified_badge_checkout(user)


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=503, detail="Stripe webhook is not configured.")
    try:
        event = stripe.Webhook.construct_event(
            payload=await request.body(),
            sig_header=stripe_signature or "",
            secret=settings.stripe_webhook_secret,
        )
    except (ValueError, stripe.error.SignatureVerificationError) as exc:
        raise HTTPException(status_code=400, detail="Invalid Stripe webhook signature.") from exc
    event_type = event["type"]
    data = event["data"]["object"]
    if event_type == "checkout.session.completed":
        user_id = data.get("client_reference_id") or data.get("metadata", {}).get("user_id")
        user = db.get(User, int(user_id)) if user_id else None
        payment_completed = data.get("payment_status") in ("paid", "no_payment_required")
        if user and data.get("mode") == "subscription" and payment_completed:
            user.subscription_status = "active"
            user.stripe_customer_id = data.get("customer")
            user.stripe_subscription_id = data.get("subscription")
        elif (
            user
            and data.get("metadata", {}).get("purchase") == "verified_badge"
            and payment_completed
        ):
            user.is_verified = True
        if user:
            db.commit()
    elif event_type in ("customer.subscription.updated", "customer.subscription.deleted"):
        user = db.query(User).filter(User.stripe_subscription_id == data.get("id")).first()
        if user:
            user.subscription_status = data.get("status", "inactive")
            if event_type == "customer.subscription.deleted":
                user.subscription_status = "inactive"
            db.commit()
    return {"received": True, "event_type": event_type}
