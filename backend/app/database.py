from supabase import Client, create_client
from app.config import SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL

_supabase_client: Client | None = None


def get_db() -> Client:
    global _supabase_client
    if _supabase_client is None:
        if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
            raise RuntimeError("CapNest Supabase credentials are not configured.")
        _supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    return _supabase_client
