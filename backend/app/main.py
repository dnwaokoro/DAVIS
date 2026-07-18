"""FastAPI application entry point."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.config import settings
from app.database import engine, Base
from app.routers import documents, citations, knowledge, review

# Create database tables
Base.metadata.create_all(bind=engine)


def _upgrade_legacy_sqlite_schema() -> None:
    """Keep pre-pivot local databases usable without a migration dependency."""
    if engine.dialect.name != "sqlite" or "citations" not in inspect(engine).get_table_names():
        return
    existing = {column["name"] for column in inspect(engine).get_columns("citations")}
    additions = {
        "support_level": "VARCHAR",
        "support_confidence": "INTEGER",
        "support_explanation": "TEXT",
        "existence_status": "VARCHAR",
        "existence_details": "TEXT",
    }
    with engine.begin() as connection:
        for column, sql_type in additions.items():
            if column not in existing:
                connection.execute(text(f"ALTER TABLE citations ADD COLUMN {column} {sql_type}"))


_upgrade_legacy_sqlite_schema()

# Create FastAPI app
app = FastAPI(
    title="SoundCite API",
    description="Evidence-backed, human-controlled legal document review API",
    version="2.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(documents.router)
app.include_router(citations.router)
app.include_router(knowledge.router)
app.include_router(review.router)


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "version": "2.0.0",
    }


# Serve uploaded files
import os
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")


# A production build is served by FastAPI so the complete application runs on
# one port. Vite remains available for frontend development with hot reload.
dist_dir = Path(__file__).resolve().parents[2] / "dist"
if dist_dir.is_dir():
    assets_dir = dist_dir / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_frontend(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")
        requested = (dist_dir / full_path).resolve()
        if requested.is_file() and (requested == dist_dir or dist_dir in requested.parents):
            return FileResponse(requested)
        return FileResponse(dist_dir / "index.html")
