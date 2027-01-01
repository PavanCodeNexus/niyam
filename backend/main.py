"""
FastAPI main application for Niyam API.
Base path: /api/v1. JSON only.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env BEFORE importing routes/services (they read env vars at import time)
load_dotenv(Path(__file__).resolve().parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routes.users import router as users_router
from routes.recaps import router as recaps_router
from routes.cards import router as cards_router
from routes.admin import router as admin_router

app = FastAPI(title="Niyam API", version="1.0.0")

# CORS for PWA frontend (set CORS_ORIGINS as a comma-separated list in production)
DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
_raw_origins = os.getenv("CORS_ORIGINS", "")
allow_origins = [o.strip().rstrip("/") for o in _raw_origins.split(",") if o.strip()] or DEFAULT_CORS_ORIGINS
allow_credentials = "*" not in allow_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "internal_error", "message": str(exc)}},
    )


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "niyam-api"}


# Include all route routers
app.include_router(users_router)
app.include_router(recaps_router)
app.include_router(cards_router)
app.include_router(admin_router)

# Phase 2 routes (placeholder)
# app.include_router(forward_check_router)

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
