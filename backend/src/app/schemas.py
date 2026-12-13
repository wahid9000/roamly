from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=1000)
    bio: str | None = Field(default=None, max_length=2000)
    interests: list[str] | None = None
    visited_countries: list[str] | None = None
    current_location: str | None = Field(default=None, max_length=160)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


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
    email: EmailStr
    password: str


class TravelPlanCreate(BaseModel):
    destination: str = Field(min_length=2, max_length=160)
    country: str = Field(default="", max_length=100)
    starts_on: date
    ends_on: date
    budget_min: int | None = Field(default=None, ge=0)
    budget_max: int | None = Field(default=None, ge=0)
    travel_type: str = Field(default="solo", pattern="^(solo|family|friends)$")
    description: str = Field(default="", max_length=2000)
    itinerary: str = Field(default="", max_length=10000)
    interests: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_dates_and_budget(self):
        if self.ends_on < self.starts_on:
            raise ValueError("End date must be on or after the start date.")
        if self.budget_min is not None and self.budget_max is not None:
            if self.budget_max < self.budget_min:
                raise ValueError("Maximum budget must be greater than or equal to minimum budget.")
        return self


class TravelPlanUpdate(TravelPlanCreate):
    status: str = Field(default="upcoming", pattern="^(upcoming|completed|cancelled)$")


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
    reviewee_id: int
    plan_id: int
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=3000)


class ReviewUpdate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=3000)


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


class JoinRequestStatusUpdate(BaseModel):
    status: str = Field(pattern="^(accepted|declined)$")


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
    plan_id: int | None = None
    image_url: str = Field(min_length=8, max_length=1000)
    caption: str = Field(default="", max_length=500)


class TripPhotoPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    plan_id: int | None
    image_url: str
    caption: str
    created_at: datetime
