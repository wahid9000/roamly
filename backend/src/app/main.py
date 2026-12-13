import logging
import re
from contextlib import asynccontextmanager
from urllib.parse import urlsplit
from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.base import RequestResponseEndpoint

from app.config import get_settings
from app.database import Base, engine
from app.routers import admin, auth, billing, community, plans, reviews, users

settings = get_settings()
logger = logging.getLogger("app.api")
REQUEST_ID_PATTERN = re.compile(r"[A-Za-z0-9._:-]{1,128}\Z")


def get_request_id(request: Request) -> str:
    request_id = getattr(request.state, "request_id", None)
    if request_id is None:
        candidate = request.headers.get("x-vercel-id") or request.headers.get("x-request-id", "")
        request_id = candidate if REQUEST_ID_PATTERN.fullmatch(candidate) else uuid4().hex
        request.state.request_id = request_id
    return request_id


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


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    request_id = get_request_id(request)
    return JSONResponse(
        status_code=exc.status_code,
        content=jsonable_encoder({"detail": exc.detail, "request_id": request_id}),
        headers={**(exc.headers or {}), "X-Request-ID": request_id},
    )


@app.exception_handler(RequestValidationError)
async def request_validation_exception_handler(request: Request, exc: RequestValidationError):
    request_id = get_request_id(request)
    details = [
        {
            "loc": error.get("loc", ()),
            "msg": error.get("msg", "Invalid input."),
            "type": error.get("type", "value_error"),
        }
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content=jsonable_encoder({"detail": details, "request_id": request_id}),
        headers={"X-Request-ID": request_id},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    request_id = get_request_id(request)
    logger.exception(
        "Unhandled API exception",
        extra={
            "request_id": request_id,
            "request_method": request.method,
            "request_path": request.url.path,
        },
    )
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred.", "request_id": request_id},
        headers={"X-Request-ID": request_id},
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
    request_id = get_request_id(request)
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
            response = JSONResponse(
                status_code=403,
                content={"detail": "Request origin is not allowed.", "request_id": request_id},
                headers={"X-Request-ID": request_id},
            )
            if settings.environment.lower() == "production":
                response.headers["Strict-Transport-Security"] = "max-age=31536000"
            return response

    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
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
