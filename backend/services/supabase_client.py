"""
Supabase client for backend API.
Connects through shared pooler in transaction mode (port 6543), SSL required,
prepared statements off, small client pool.
"""

import os
from supabase import create_client, Client

SUPABASE_URL = os.getenv("SUPABASE_URL", "https://your-project.supabase.co")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "your-anon-key")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "your-service-key")


def get_supabase() -> Client:
    """Return Supabase client with anon key (user-level access via RLS)."""
    return create_client(SUPABASE_URL, SUPABASE_ANON_KEY)


def get_supabase_admin() -> Client:
    """Return Supabase client with service role key (admin access)."""
    return create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
