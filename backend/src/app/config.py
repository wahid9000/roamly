from functools import lru_cache
from urllib.parse import parse_qs, urlsplit

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Travel Buddy API"
    environment: str = "development"
    secret_key: str = "local-development-secret-change-before-deployment"
    database_url: str = "sqlite:///./travel_buddy.db"
    database_url_unpooled: str | None = None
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
        frontend = urlsplit(self.frontend_origin)
        if (
            frontend.scheme not in ("http", "https")
            or not frontend.netloc
            or frontend.path
            or frontend.query
            or frontend.fragment
        ):
            raise ValueError("FRONTEND_ORIGIN must be an origin without a path or query.")
        if self.environment.lower() == "production":
            if self.secret_key == "local-development-secret-change-before-deployment":
                raise ValueError("SECRET_KEY must be configured for production.")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true in production.")
            if self.auto_create_tables:
                raise ValueError(
                    "AUTO_CREATE_TABLES must be false in production; run Alembic migrations."
                )
            database = urlsplit(self.database_url)
            if database.scheme not in {"postgres", "postgresql", "postgresql+psycopg"}:
                raise ValueError("DATABASE_URL must use PostgreSQL in production.")
            sslmode = parse_qs(database.query).get("sslmode", [""])[0]
            if sslmode not in {"require", "verify-ca", "verify-full"}:
                raise ValueError("DATABASE_URL must require TLS with sslmode=require or stronger.")
            if self.database_url_unpooled:
                migration_database = urlsplit(self.database_url_unpooled)
                migration_sslmode = parse_qs(migration_database.query).get("sslmode", [""])[0]
                if migration_database.scheme not in {
                    "postgres",
                    "postgresql",
                    "postgresql+psycopg",
                } or migration_sslmode not in {"require", "verify-ca", "verify-full"}:
                    raise ValueError(
                        "DATABASE_URL_UNPOOLED must use PostgreSQL with TLS for migrations."
                    )
            urls = {
                "FRONTEND_ORIGIN": self.frontend_origin,
                "STRIPE_SUCCESS_URL": self.stripe_success_url,
                "STRIPE_CANCEL_URL": self.stripe_cancel_url,
            }
            for name, value in urls.items():
                if urlsplit(value).scheme != "https" or not urlsplit(value).netloc:
                    raise ValueError(f"{name} must use HTTPS in production.")
        return self


def sqlalchemy_database_url(database_url: str) -> str:
    for scheme in ("postgres://", "postgresql://"):
        if database_url.startswith(scheme):
            return "postgresql+psycopg://" + database_url[len(scheme) :]
    return database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
