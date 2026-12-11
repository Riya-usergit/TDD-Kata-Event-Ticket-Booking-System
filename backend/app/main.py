"""FastAPI application entry point."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import auth, bookings, events
from app.seed import seed_initial_data


def _resolve_static_dir(static_dir: Path | None) -> Path | None:
    """Locate the built frontend directory if present on disk."""
    if static_dir is not None:
        return static_dir if (static_dir / "index.html").is_file() else None
    backend_root = Path(__file__).resolve().parent.parent
    for candidate in (backend_root / "static", backend_root.parent / "frontend" / "dist"):
        if (candidate / "index.html").is_file():
            return candidate
    return None


def create_app(
    *,
    seed_on_startup: bool = True,
    serve_frontend: bool = True,
    static_dir: Path | None = None,
) -> FastAPI:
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

    resolved_static = _resolve_static_dir(static_dir) if serve_frontend else None
    if resolved_static is not None:
        resolved_root = resolved_static.resolve()
        assets_dir = resolved_root / "assets"
        if assets_dir.is_dir():
            application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

        @application.get("/{full_path:path}", include_in_schema=False)
        def serve_spa(full_path: str):
            """Serve built React SPA files while preserving 404s for unknown /api routes."""
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="Not Found")
            if full_path:
                candidate = (resolved_root / full_path).resolve()
                if candidate.is_relative_to(resolved_root) and candidate.is_file():
                    return FileResponse(candidate)
            return FileResponse(resolved_root / "index.html")

    return application


app = create_app()
