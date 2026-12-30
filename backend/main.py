"""
FastAPI main application for Niyam API.
Base path: /api/v1. JSON only.
"""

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

# CORS for PWA frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict in production
    allow_credentials=True,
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
    uvicorn.run(app, host="0.0.0.0", port=8000)
