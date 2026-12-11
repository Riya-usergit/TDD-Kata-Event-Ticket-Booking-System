"""FastAPI application entry point."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import auth, bookings, events
from app.seed import seed_initial_data


def create_app(*, seed_on_startup: bool = True) -> FastAPI:
    """Create and configure the FastAPI application instance."""

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
        """Ensure database tables exist and seed starter data on startup."""
        Base.metadata.create_all(bind=engine)
        if seed_on_startup:
            db = SessionLocal()
            try:
                seed_initial_data(db)
            finally:
                db.close()
        yield

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="RESTful API for the Event Ticket Booking System.",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(auth.router)
    application.include_router(events.router)
    application.include_router(bookings.router)

    @application.exception_handler(IntegrityError)
    async def integrity_error_handler(_request: Request, _exc: IntegrityError) -> JSONResponse:
        return JSONResponse(
            status_code=409,
            content={"detail": "A database uniqueness or integrity constraint was violated."},
        )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal server error occurred."},
        )

    @application.get("/api/health", tags=["health"])
    def health_check() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    return application


app = create_app()
