"""
Shared Supabase client for all workers.
Connects through shared pooler in transaction mode (port 6543), SSL required,
prepared statements off, small client pool.
"""

import logging
from pathlib import Path

import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Load workers/.env relative to this file
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# Keep worker logs readable (httpx logs every Supabase request at INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

SUPABASE_URL = os.getenv("SUPABASE_URL", "https://your-project.supabase.co")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "your-anon-key")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "your-service-key")


def get_supabase(use_service_role: bool = False) -> Client:
    """Return Supabase client. Use service role key for workers (server-side)."""
    key = SUPABASE_SERVICE_KEY if use_service_role else SUPABASE_ANON_KEY
    return create_client(SUPABASE_URL, key)


def get_supabase_admin() -> Client:
    """Return Supabase client with service role key (admin access)."""
    return create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
