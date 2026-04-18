from supabase import Client, create_client

from config import get_settings

_settings = get_settings()

supabase_admin: Client = create_client(
    str(_settings.supabase_url),
    _settings.supabase_service_role_key,
)

supabase_public: Client = create_client(
    str(_settings.supabase_url),
    _settings.supabase_anon_key,
)
