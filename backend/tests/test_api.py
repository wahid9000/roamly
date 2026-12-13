import logging
from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import Settings, sqlalchemy_database_url
from app.database import SessionLocal
from app.dependencies import get_current_user
from app.main import app
from app.models import User
from app.routers.community import _cloudinary_signature
from app.schemas import (
    JoinRequestCreate,
    LoginRequest,
    ReviewCreate,
    TravelPlanCreate,
    TravelPlanUpdate,
    TripPhotoCreate,
    UserCreate,
    UserUpdate,
)


def create_account(client: TestClient, label: str):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": f"{label}-{id(client)}@example.com",
            "password": "Travel-Buddy-123!",
            "full_name": f"{label.title()} Traveler",
        },
    )
    assert response.status_code == 201
    return response.json()


def create_plan(client: TestClient, destination: str = "Kyoto"):
    start = date.today() + timedelta(days=30)
    payload = {
        "destination": destination,
        "country": "Japan",
        "starts_on": start.isoformat(),
        "ends_on": (start + timedelta(days=5)).isoformat(),
        "travel_type": "solo",
        "interests": ["food", "culture"],
        "description": "A relaxed trip to explore local neighborhoods.",
    }
    return client.post("/api/v1/travel-plans", json=payload)


def test_neon_postgres_urls_use_psycopg_driver():
    assert (
        sqlalchemy_database_url(
            "postgresql://user:pass@ep-example-pooler.region.aws.neon.tech/app?sslmode=require"
        )
        == "postgresql+psycopg://user:pass@ep-example-pooler.region.aws.neon.tech/app?sslmode=require"
    )
    assert (
        sqlalchemy_database_url("postgres://user:pass@db.example/app")
        == "postgresql+psycopg://user:pass@db.example/app"
    )
    configured = "postgresql+psycopg://user:pass@db.example/app"
    assert sqlalchemy_database_url(configured) == configured


def test_cloudinary_signature_matches_documented_sha1_example():
    assert _cloudinary_signature({"timestamp": "1315060510"}, "abcd") == (
        "a21ad0f63beb4de2e5575204b79ab90bffb02c10"
    )


def test_production_settings_require_https_origins_and_secure_cookies():
    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            secret_key="a-unique-production-secret-for-testing",
            cookie_secure=True,
            auto_create_tables=False,
            frontend_origin="http://app.example.com",
            stripe_success_url="https://app.example.com/dashboard",
            stripe_cancel_url="https://app.example.com/pricing",
        )
    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            secret_key="a-unique-production-secret-for-testing",
            cookie_secure=True,
            auto_create_tables=False,
            database_url="sqlite:///./travel_buddy.db",
            frontend_origin="https://app.example.com",
            stripe_success_url="https://app.example.com/dashboard",
            stripe_cancel_url="https://app.example.com/pricing",
        )
    with pytest.raises(ValidationError):
        Settings(
            environment="production",
            secret_key="a-unique-production-secret-for-testing",
            cookie_secure=False,
            auto_create_tables=False,
            frontend_origin="https://app.example.com",
            stripe_success_url="https://app.example.com/dashboard",
            stripe_cancel_url="https://app.example.com/pricing",
        )


def test_production_settings_accept_secure_neon_urls():
    settings = Settings(
        environment="production",
        secret_key="a-unique-production-secret-for-testing",
        database_url=(
            "postgresql://app:password@ep-example-pooler.region.aws.neon.tech/app?sslmode=require"
        ),
        database_url_unpooled=(
            "postgresql://app:password@ep-example.region.aws.neon.tech/app?sslmode=require"
        ),
        cookie_secure=True,
        auto_create_tables=False,
        frontend_origin="https://app.example.com",
        stripe_success_url="https://app.example.com/dashboard",
        stripe_cancel_url="https://app.example.com/pricing",
    )
    assert settings.database_url_unpooled is not None


def test_mutations_require_the_configured_browser_origin():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        create_account(client, "csrf-check")
        denied = client.patch(
            "/api/v1/users/me",
            json={"bio": "Not accepted from another origin."},
            headers={"Origin": "https://attacker.example"},
        )
        assert denied.status_code == 403
        allowed = client.patch(
            "/api/v1/users/me",
            json={"bio": "Accepted from the configured app."},
        )
        assert allowed.status_code == 200


def test_browser_mutations_without_an_origin_are_rejected():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"missing-origin-{id(client)}@example.com",
                "password": "Travel-Buddy-123!",
                "full_name": "Missing Origin",
            },
        )
    assert response.status_code == 403


def test_http_errors_include_request_id_and_keep_detail_shape():
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/travel-plans/2147483647",
            headers={"X-Request-ID": "test-request-123"},
        )

    assert response.status_code == 404
    assert response.json()["detail"] == "Travel plan not found."
    assert response.json()["request_id"] == "test-request-123"
    assert response.headers["x-request-id"] == "test-request-123"


def test_validation_errors_do_not_echo_submitted_values():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"validation-{id(client)}@example.com",
                "password": "short",
                "full_name": "Validation User",
            },
        )

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"]
    assert all("input" not in item and "ctx" not in item for item in response.json()["detail"])
    assert response.json()["request_id"] == response.headers["x-request-id"]


def test_unhandled_errors_are_logged_and_return_a_generic_response(monkeypatch, caplog):
    def raise_unexpected_error():
        raise RuntimeError("internal database detail")

    monkeypatch.setitem(app.dependency_overrides, get_current_user, raise_unexpected_error)
    with caplog.at_level(logging.ERROR, logger="app.api"):
        with TestClient(app, raise_server_exceptions=False) as client:
            response = client.get("/api/v1/auth/me")

    assert response.status_code == 500
    assert response.json()["detail"] == "An unexpected error occurred."
    assert "internal database detail" not in response.text
    request_id = response.headers["x-request-id"]
    assert response.json()["request_id"] == request_id
    assert any(
        record.getMessage() == "Unhandled API exception" and record.request_id == request_id
        for record in caplog.records
    )


def test_session_cookie_honors_secure_setting(monkeypatch):
    monkeypatch.setattr(
        "app.routers.auth.get_settings",
        lambda: SimpleNamespace(cookie_secure=True, access_token_expire_minutes=60),
    )
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"secure-cookie-{id(client)}@example.com",
                "password": "Travel-Buddy-123!",
                "full_name": "Secure Cookie",
            },
        )
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "secure" in cookie
    assert "samesite=lax" in cookie


def test_logout_clears_session_cookie():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        create_account(client, "logout")
        response = client.post("/api/v1/auth/logout")

        assert response.status_code == 204
        cookie = response.headers["set-cookie"].lower()
        assert "travel_buddy_session=" in cookie
        assert "max-age=0" in cookie
        assert client.get("/api/v1/auth/me").status_code == 401


def test_production_responses_include_hsts(monkeypatch):
    monkeypatch.setattr("app.main.settings.environment", "production")
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        response = client.get("/health")
    assert response.headers["strict-transport-security"] == "max-age=31536000"


def test_registration_and_plan_access():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        suffix = str(date.today().toordinal()) + str(id(client))
        registered = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"traveler-{suffix}@example.com",
                "password": "Travel-Buddy-123!",
                "full_name": "Avery Traveler",
            },
        )
        assert registered.status_code == 201
        assert registered.json()["role"] == "user"
        assert "travel_buddy_session" in client.cookies

        start = date.today() + timedelta(days=30)
        created = client.post(
            "/api/v1/travel-plans",
            json={
                "destination": "Kyoto",
                "country": "Japan",
                "starts_on": start.isoformat(),
                "ends_on": (start + timedelta(days=5)).isoformat(),
                "travel_type": "solo",
                "interests": ["food", "culture"],
            },
        )
        assert created.status_code == 201
        assert created.json()["destination"] == "Kyoto"


def test_search_pagination_is_bounded():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        assert client.get("/api/v1/users?limit=101").status_code == 422
        assert client.get("/api/v1/travel-plans?offset=-1").status_code == 422
        assert client.get("/api/v1/users", params={"interest": "x" * 81}).status_code == 422
        assert client.get(
            "/api/v1/travel-plans",
            params={"starts_after": "2027-05-20", "ends_before": "2027-05-10"},
        ).status_code == 422


def test_auth_and_profile_text_fields_are_trimmed_and_bounded():
    user = UserCreate(
        email="  traveler@example.com  ",
        password="Travel-Buddy-123!",
        full_name="  Avery Traveler  ",
    )
    assert user.email == "traveler@example.com"
    assert user.full_name == "Avery Traveler"

    with pytest.raises(ValidationError):
        UserCreate(email="traveler@example.com", password="Travel-Buddy-123!", full_name="  ")
    with pytest.raises(ValidationError):
        UserCreate(email="not-an-email", password="Travel-Buddy-123!", full_name="Avery")
    with pytest.raises(ValidationError):
        UserCreate(
            email="a" * 245 + "@example.com",
            password="Travel-Buddy-123!",
            full_name="Avery",
        )
    with pytest.raises(ValidationError):
        UserCreate(email="traveler@example.com", password="short", full_name="Avery")
    with pytest.raises(ValidationError):
        UserCreate(email="traveler@example.com", password="p" * 129, full_name="Avery")
    with pytest.raises(ValidationError):
        UserCreate(email="traveler@example.com", password="Travel-Buddy-123!", full_name="A" * 121)
    with pytest.raises(ValidationError):
        LoginRequest(email="bad-email", password="some-password")
    with pytest.raises(ValidationError):
        LoginRequest(email="traveler@example.com", password="")
    with pytest.raises(ValidationError):
        LoginRequest(email="traveler@example.com", password="p" * 129)
    with pytest.raises(ValidationError):
        UserUpdate(full_name="   ")
    with pytest.raises(ValidationError):
        UserUpdate(full_name=None)
    with pytest.raises(ValidationError):
        UserUpdate(avatar_url="http://images.example.com/avatar.png")
    with pytest.raises(ValidationError):
        UserUpdate(interests=["x" * 81])
    with pytest.raises(ValidationError):
        UserUpdate(bio="x" * 2001)
    with pytest.raises(ValidationError):
        UserUpdate(current_location="x" * 161)
    with pytest.raises(ValidationError):
        UserUpdate(visited_countries=[f"Country {number}" for number in range(21)])
    with pytest.raises(ValidationError):
        UserUpdate(latitude=float("nan"))
    assert UserUpdate(interests=["  food  ", " "]).interests == ["food"]


def test_plan_review_join_and_photo_fields_are_validated():
    start = date.today() + timedelta(days=10)
    valid_plan = {
        "destination": "  Kyoto  ",
        "starts_on": start,
        "ends_on": start + timedelta(days=3),
        "interests": ["  food ", "culture"],
    }
    plan = TravelPlanCreate(**valid_plan)
    assert plan.destination == "Kyoto"
    assert plan.interests == ["food", "culture"]

    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "destination": "  "})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "interests": ["x" * 81]})
    with pytest.raises(ValidationError):
        TravelPlanCreate(
            **{**valid_plan, "interests": [f"Interest {number}" for number in range(21)]}
        )
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "budget_min": 200, "budget_max": 100})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "budget_min": -1})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "budget_max": 2_147_483_648})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "travel_type": "unknown"})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "country": "x" * 101})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "description": "x" * 2001})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "itinerary": "x" * 10001})
    with pytest.raises(ValidationError):
        TravelPlanCreate(**{**valid_plan, "starts_on": date.today() - timedelta(days=1)})
    with pytest.raises(ValidationError):
        TravelPlanUpdate(**{**valid_plan, "starts_on": date.today() - timedelta(days=1)})
    assert TravelPlanUpdate(
        **{
            **valid_plan,
            "starts_on": date.today() - timedelta(days=10),
            "status": "completed",
        }
    ).status == "completed"

    with pytest.raises(ValidationError):
        ReviewCreate(reviewee_id=1, plan_id=1, rating=6, comment="A valid length comment")
    with pytest.raises(ValidationError):
        ReviewCreate(reviewee_id=0, plan_id=1, rating=5, comment="A valid length comment")
    with pytest.raises(ValidationError):
        ReviewCreate(reviewee_id=1, plan_id=1, rating=5, comment="          ")
    assert JoinRequestCreate(message="  hello host  ").message == "hello host"
    assert JoinRequestCreate(message="   ").message == ""
    with pytest.raises(ValidationError):
        JoinRequestCreate(message="x" * 1001)
    assert TripPhotoCreate(
        image_url="https://res.cloudinary.com/demo/image/upload/photo.jpg"
    ).image_url.startswith("https://")
    with pytest.raises(ValidationError):
        TripPhotoCreate(image_url="javascript:alert(1)")


def test_unpaid_stripe_checkout_does_not_grant_entitlements(monkeypatch):
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        user = create_account(client, "stripe-unpaid")
        event = {
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "client_reference_id": str(user["id"]),
                    "mode": "subscription",
                    "payment_status": "unpaid",
                    "customer": "cus_test",
                    "subscription": "sub_test",
                    "metadata": {"user_id": str(user["id"])},
                }
            },
        }
        monkeypatch.setattr(
            "app.routers.billing.get_settings",
            lambda: SimpleNamespace(stripe_webhook_secret="whsec_test"),
        )
        monkeypatch.setattr(
            "app.routers.billing.stripe.Webhook.construct_event",
            lambda **kwargs: event,
        )

        assert client.post("/api/v1/billing/webhook", content=b"{}").status_code == 200
        event["data"]["object"].update(
            mode="payment",
            metadata={"user_id": str(user["id"]), "purchase": "verified_badge"},
        )
        assert client.post("/api/v1/billing/webhook", content=b"{}").status_code == 200
        with SessionLocal() as db:
            account = db.get(User, user["id"])
            assert account is not None
            assert account.subscription_status == "inactive"
            assert account.is_verified is False


def test_plan_dates_are_validated():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        result = client.post(
            "/api/v1/auth/register",
            json={
                "email": f"dates-{id(client)}@example.com",
                "password": "Travel-Buddy-123!",
                "full_name": "Date Tester",
            },
        )
        assert result.status_code == 201
        invalid = client.post(
            "/api/v1/travel-plans",
            json={
                "destination": "Lisbon",
                "starts_on": "2027-05-15",
                "ends_on": "2027-05-10",
            },
        )
        assert invalid.status_code == 422


def test_profile_map_coordinates_are_validated_and_rounded():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        user = create_account(client, "map-traveler")
        incomplete = client.patch("/api/v1/users/me", json={"latitude": 35.68})
        assert incomplete.status_code == 422
        null_name = client.patch("/api/v1/users/me", json={"full_name": None})
        assert null_name.status_code == 422
        invalid = client.patch("/api/v1/users/me", json={"latitude": 95})
        assert invalid.status_code == 422

        updated = client.patch(
            "/api/v1/users/me",
            json={"current_location": "Kyoto, Japan", "latitude": 35.68, "longitude": 139.74},
        )
        assert updated.status_code == 200
        public = client.get(f"/api/v1/users/{user['id']}")
        assert public.json()["latitude"] == 35.7
        assert public.json()["longitude"] == 139.7


def test_admin_can_read_audit_activity():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        user = create_account(client, "activity-admin")
        with SessionLocal() as db:
            account = db.get(User, user["id"])
            assert account is not None
            account.role = "admin"
            db.commit()
        response = client.get("/api/v1/admin/activity")
        assert response.status_code == 200
        assert any(item["action"] == "user.registered" for item in response.json())


def test_users_cannot_edit_other_travelers_plans_or_access_admin():
    with TestClient(app, headers={"Origin": "http://localhost:3000"}) as client:
        create_account(client, "host")
        created = create_plan(client)
        assert created.status_code == 201
        plan_id = created.json()["id"]

        client.post("/api/v1/auth/logout")
        create_account(client, "guest")
        denied_update = client.patch(
            f"/api/v1/travel-plans/{plan_id}",
            json={
                "destination": "Osaka",
                "country": "Japan",
                "starts_on": (date.today() + timedelta(days=30)).isoformat(),
                "ends_on": (date.today() + timedelta(days=35)).isoformat(),
                "travel_type": "solo",
            },
        )
        assert denied_update.status_code == 403
        assert client.get("/api/v1/admin/overview").status_code == 403


def test_requester_can_see_accepted_trip_and_acceptance_notification():
    headers = {"Origin": "http://localhost:3000"}
    with TestClient(app, headers=headers) as host, TestClient(app, headers=headers) as guest:
        create_account(host, "join-status-host")
        plan = create_plan(host)
        create_account(guest, "join-status-guest")

        join_request = guest.post(
            f"/api/v1/travel-plans/{plan.json()['id']}/join-requests",
            json={"message": "I would love to join."},
        )
        assert join_request.status_code == 201

        pending = guest.get("/api/v1/travel-plans/me/join-requests")
        assert pending.status_code == 200
        assert pending.json()[0]["status"] == "pending"

        accepted = host.patch(
            f"/api/v1/travel-plans/{plan.json()['id']}/join-requests/{join_request.json()['id']}",
            json={"status": "accepted"},
        )
        assert accepted.status_code == 200

        mine = guest.get("/api/v1/travel-plans/me/join-requests")
        assert mine.status_code == 200
        assert mine.json()[0]["status"] == "accepted"
        assert mine.json()[0]["plan"]["destination"] == "Kyoto"

        notifications = guest.get("/api/v1/notifications")
        assert notifications.status_code == 200
        assert "was accepted" in notifications.json()[0]["message"]


def test_review_requires_completed_trip_and_can_be_added_by_accepted_guest():
    headers = {"Origin": "http://localhost:3000"}
    with TestClient(app, headers=headers) as host, TestClient(app, headers=headers) as guest:
        host_user = create_account(host, "review-host")
        plan = create_plan(host)
        assert plan.status_code == 201
        create_account(guest, "review-guest")
        join_request = guest.post(
            f"/api/v1/travel-plans/{plan.json()['id']}/join-requests",
            json={"message": "I would love to join."},
        )
        assert join_request.status_code == 201
        response = host.patch(
            f"/api/v1/travel-plans/{plan.json()['id']}/join-requests/{join_request.json()['id']}",
            json={"status": "accepted"},
        )
        assert response.status_code == 200
        existing_plan = plan.json()
        completed = host.patch(
            f"/api/v1/travel-plans/{existing_plan['id']}",
            json={
                "destination": existing_plan["destination"],
                "country": existing_plan["country"],
                "starts_on": existing_plan["starts_on"],
                "ends_on": existing_plan["ends_on"],
                "budget_min": existing_plan["budget_min"],
                "budget_max": existing_plan["budget_max"],
                "travel_type": existing_plan["travel_type"],
                "description": existing_plan["description"],
                "itinerary": existing_plan["itinerary"],
                "interests": existing_plan["interests"],
                "status": "completed",
            },
        )
        assert completed.status_code == 200
        review = guest.post(
            "/api/v1/reviews",
            json={
                "reviewee_id": host_user["id"],
                "plan_id": existing_plan["id"],
                "rating": 5,
                "comment": "A thoughtful and wonderful travel companion.",
            },
        )
        assert review.status_code == 201
