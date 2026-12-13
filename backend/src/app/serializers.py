from statistics import mean

from app.models import Review, TravelPlan, User


def user_public(user: User, reviews: list[Review] | None = None) -> dict:
    received = reviews if reviews is not None else user.reviews_received
    return {
        "id": user.id,
        "full_name": user.full_name,
        "avatar_url": user.avatar_url,
        "bio": user.bio,
        "interests": [item for item in user.interests.split(",") if item],
        "visited_countries": [item for item in user.visited_countries.split(",") if item],
        "current_location": user.current_location,
        "latitude": round(user.latitude, 1) if user.latitude is not None else None,
        "longitude": round(user.longitude, 1) if user.longitude is not None else None,
        "is_verified": user.is_verified,
        "average_rating": round(mean([review.rating for review in received]), 1)
        if received
        else None,
        "review_count": len(received),
    }


def user_private(user: User) -> dict:
    return {**user_public(user), "email": user.email, "role": user.role}


def plan_public(plan: TravelPlan) -> dict:
    from app.serializers import user_public

    return {
        "id": plan.id,
        "owner_id": plan.owner_id,
        "destination": plan.destination,
        "country": plan.country,
        "starts_on": plan.starts_on,
        "ends_on": plan.ends_on,
        "budget_min": plan.budget_min,
        "budget_max": plan.budget_max,
        "travel_type": plan.travel_type,
        "description": plan.description,
        "itinerary": plan.itinerary,
        "interests": [item for item in plan.interests.split(",") if item],
        "status": plan.status,
        "created_at": plan.created_at,
        "owner": user_public(plan.owner),
    }
