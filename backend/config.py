from functools import lru_cache
from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', case_sensitive=False)

    app_name: str = 'Self Calendar API'
    app_env: str = 'development'
    app_host: str = '0.0.0.0'
    app_port: int = 8000
    app_version: str = '1.0.0'

    cors_allow_origins: str = '*'

    supabase_url: AnyHttpUrl
    supabase_anon_key: str
    supabase_service_role_key: str

    resend_smtp_host: str = 'smtp.resend.com'
    resend_smtp_port: int = 587
    resend_smtp_user: str = 'resend'
    resend_smtp_password: str = ''
    resend_from_email: str = ''
    resend_from_name: str = 'Self Calendar'

    redis_url: str = 'redis://localhost:6379/0'

    server_region_label: str = 'Pterodactyl • Viet Nam'


@lru_cache
def get_settings() -> Settings:
    return Settings()
