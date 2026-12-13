from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Travel Buddy API"
    environment: str = "development"
    secret_key: str = "local-development-secret-change-before-deployment"
    database_url: str = "sqlite:///./travel_buddy.db"
    frontend_origin: str = "http://localhost:3000"
    cookie_secure: bool = False
    auto_create_tables: bool = True
    access_token_expire_minutes: int = 60 * 24 * 7
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    stripe_monthly_price_id: str | None = None
    stripe_yearly_price_id: str | None = None
    stripe_verified_badge_price_id: str | None = None
    stripe_success_url: str = "http://localhost:3000/dashboard?billing=success"
    stripe_cancel_url: str = "http://localhost:3000/pricing?billing=cancelled"
    cloudinary_cloud_name: str | None = None
    cloudinary_api_key: str | None = None
    cloudinary_api_secret: str | None = None

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @model_validator(mode="after")
    def validate_deployment_settings(self):
        if self.environment.lower() == "production":
            if self.secret_key == "local-development-secret-change-before-deployment":
                raise ValueError("SECRET_KEY must be configured for production.")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production.")
            if self.auto_create_tables:
                raise ValueError(
                    "AUTO_CREATE_TABLES must be false in production; run Alembic migrations."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
