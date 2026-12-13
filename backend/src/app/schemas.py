from datetime import date, datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

MAX_LIST_ITEMS = 20
MAX_LIST_ITEM_LENGTH = 80
MAX_BUDGET = 2_147_483_647


def _trim_text(value):
    return value.strip() if isinstance(value, str) else value


def _trim_list(value):
    if not isinstance(value, list):
        return value
    return [
        item.strip() if isinstance(item, str) else item
        for item in value
        if not isinstance(item, str) or item.strip()
    ]


def _validate_text_list(value):
    cleaned = _trim_list(value)
    if isinstance(cleaned, list) and any(
        isinstance(item, str) and len(item) > MAX_LIST_ITEM_LENGTH for item in cleaned
    ):
        raise ValueError(f"List items must be {MAX_LIST_ITEM_LENGTH} characters or fewer.")
    return cleaned


def _validate_https_url(value, error_message="Enter a valid HTTPS URL."):
    if value is None or not isinstance(value, str):
        return value
    value = value.strip()
    if not value:
        return None
    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
        _ = parsed.port
    except ValueError as exc:
        raise ValueError(error_message) from exc
    if (
        parsed.scheme != "https"
        or not hostname
        or any(character.isspace() for character in value)
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise ValueError(error_message)
    return value


class UserCreate(BaseModel):
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=10, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)

    @field_validator("email", "full_name", mode="before")
    @classmethod
    def trim_registration_text(cls, value):
        return _trim_text(value)


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=1000)
    bio: str | None = Field(default=None, max_length=2000)
    interests: list[str] | None = Field(default=None, max_length=MAX_LIST_ITEMS)
    visited_countries: list[str] | None = Field(default=None, max_length=MAX_LIST_ITEMS)
    current_location: str | None = Field(default=None, max_length=160)
    latitude: float | None = Field(default=None, ge=-90, le=90, allow_inf_nan=False)
    longitude: float | None = Field(default=None, ge=-180, le=180, allow_inf_nan=False)

    @field_validator("full_name", "bio", "current_location", mode="before")
    @classmethod
    def trim_profile_text(cls, value):
        if value is None:
            raise ValueError("This field cannot be null.")
        return _trim_text(value)

    @field_validator("avatar_url", mode="before")
    @classmethod
    def validate_avatar_url(cls, value):
        return _validate_https_url(value)

    @field_validator("interests", "visited_countries", mode="before")
    @classmethod
    def validate_profile_lists(cls, value):
        return _validate_text_list(value)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    avatar_url: str | None
    bio: str
    interests: list[str]
    visited_countries: list[str]
    current_location: str
    latitude: float | None
    longitude: float | None
    is_verified: bool
    average_rating: float | None = None
    review_count: int = 0


class UserPrivate(UserPublic):
    email: EmailStr
    role: str


class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def trim_email(cls, value):
        return _trim_text(value)


class TravelPlanFields(BaseModel):
    destination: str = Field(min_length=2, max_length=160)
    country: str = Field(default="", max_length=100)
    starts_on: date
    ends_on: date
    budget_min: int | None = Field(default=None, ge=0, le=MAX_BUDGET)
    budget_max: int | None = Field(default=None, ge=0, le=MAX_BUDGET)
    travel_type: Literal["solo", "family", "friends"] = "solo"
    description: str = Field(default="", max_length=2000)
    itinerary: str = Field(default="", max_length=10000)
    interests: list[str] = Field(default_factory=list, max_length=MAX_LIST_ITEMS)

    @field_validator("destination", "country", "description", "itinerary", mode="before")
    @classmethod
    def trim_plan_text(cls, value):
        return _trim_text(value)

    @field_validator("interests", mode="before")
    @classmethod
    def validate_interests(cls, value):
        return _validate_text_list(value)

    @model_validator(mode="after")
    def validate_dates_and_budget(self):
        if self.ends_on < self.starts_on:
            raise ValueError("End date must be on or after the start date.")
        if self.budget_min is not None and self.budget_max is not None:
            if self.budget_max < self.budget_min:
                raise ValueError("Maximum budget must be greater than or equal to minimum budget.")
        return self


class TravelPlanCreate(TravelPlanFields):
    @model_validator(mode="after")
    def validate_start_date(self):
        if self.starts_on < date.today():
            raise ValueError("Start date must be today or later.")
        return self


class TravelPlanUpdate(TravelPlanFields):
    status: Literal["upcoming", "completed", "cancelled"] = "upcoming"

    @model_validator(mode="after")
    def validate_upcoming_start_date(self):
        if self.status == "upcoming" and self.starts_on < date.today():
            raise ValueError("Upcoming trips must start today or later.")
        return self


class TravelPlanPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    destination: str
    country: str
    starts_on: date
    ends_on: date
    budget_min: int | None
    budget_max: int | None
    travel_type: str
    description: str
    itinerary: str
    interests: list[str]
    status: str
    created_at: datetime
    owner: UserPublic


class ReviewCreate(BaseModel):
    reviewee_id: int = Field(gt=0)
    plan_id: int = Field(gt=0)
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=3000)

    @field_validator("comment", mode="before")
    @classmethod
    def trim_comment(cls, value):
        return _trim_text(value)


class ReviewUpdate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=3000)

    @field_validator("comment", mode="before")
    @classmethod
    def trim_comment(cls, value):
        return _trim_text(value)


class ReviewPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reviewer_id: int
    reviewee_id: int
    plan_id: int
    rating: int
    comment: str
    created_at: datetime
    reviewer: UserPublic


class JoinRequestCreate(BaseModel):
    message: str = Field(default="", max_length=1000)

    @field_validator("message", mode="before")
    @classmethod
    def trim_message(cls, value):
        return _trim_text(value)


class JoinRequestStatusUpdate(BaseModel):
    status: Literal["accepted", "declined"]


class JoinRequestPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plan_id: int
    requester_id: int
    message: str
    status: str
    created_at: datetime


class JoinRequestWithPlanPublic(JoinRequestPublic):
    plan: TravelPlanPublic


class NotificationPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    message: str
    link: str
    read_at: datetime | None
    created_at: datetime


class ActivityPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_id: int | None
    action: str
    entity_type: str
    entity_id: int | None
    summary: str
    created_at: datetime


class TripPhotoCreate(BaseModel):
    plan_id: int | None = Field(default=None, gt=0)
    image_url: str = Field(min_length=8, max_length=1000)
    caption: str = Field(default="", max_length=500)

    @field_validator("image_url", mode="before")
    @classmethod
    def validate_image_url(cls, value):
        return _validate_https_url(value, "Image URL must be a valid HTTPS URL.")

    @field_validator("caption", mode="before")
    @classmethod
    def trim_caption(cls, value):
        return _trim_text(value)


class TripPhotoPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    plan_id: int | None
    image_url: str
    caption: str
    created_at: datetime
