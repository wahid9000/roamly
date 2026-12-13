from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import RequestResponseEndpoint

from app.config import get_settings
from app.database import Base, engine
from app.routers import admin, auth, billing, community, plans, reviews, users

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.auto_create_tables:
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="A versioned API for discovering travelers, organizing trips, and building trust.",
    openapi_url="/api/v1/openapi.json",
    docs_url="/api/v1/docs",
    redoc_url="/api/v1/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Stripe-Signature"],
)


@app.middleware("http")
async def enforce_csrf_origin(
    request: Request,
    call_next: RequestResponseEndpoint,
) -> Response:
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and request.url.path != (
        "/api/v1/billing/webhook"
    ):
        origin = request.headers.get("origin")
        if origin is None:
            referer = request.headers.get("referer")
            if referer:
                parsed_referer = urlsplit(referer)
                if parsed_referer.scheme and parsed_referer.netloc:
                    origin = f"{parsed_referer.scheme}://{parsed_referer.netloc}"
        if origin is None or origin.rstrip("/") != settings.frontend_origin.rstrip("/"):
            return JSONResponse(
                status_code=403,
                content={"detail": "Request origin is not allowed."},
            )

    response = await call_next(request)
    if settings.environment.lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response


for router in (
    auth.router,
    users.router,
    plans.router,
    reviews.router,
    community.router,
    billing.router,
    admin.router,
):
    app.include_router(router, prefix="/api/v1")


@app.get("/health", tags=["operations"])
def health():
    return {"status": "ok"}
