from typing import Any

from fastapi import APIRouter, Request, status
from pydantic import BaseModel, Field

from supabase_client import supabase_admin
from utils.errors import raise_api_error

router = APIRouter(prefix='/settings', tags=['settings'])


ALLOWED_THEME_VARIANTS = {'cyanPurple', 'sakuraPink', 'cyberBlue', 'pastelAnime', 'neonNight'}
ALLOWED_GLASS_INTENSITY = {'low', 'medium', 'high'}
ALLOWED_ANIMATION_LEVEL = {'low', 'medium', 'high'}


class SettingsPatchInput(BaseModel):
    appearance: dict[str, Any] | None = None
    notification_preferences: dict[str, Any] | None = None
    default_currency: str | None = Field(default=None, min_length=3, max_length=8)
    enabled_currencies: list[str] | None = None


def _ensure_user_settings(user_id: str) -> dict[str, Any]:
    existing = (
        supabase_admin.table('user_settings')
        .select('*')
        .eq('user_id', user_id)
        .limit(1)
        .execute()
    )

    if existing.data:
        return existing.data[0]

    created = (
        supabase_admin.table('user_settings')
        .insert(
            {
                'user_id': user_id,
                'default_currency': 'VND',
                'enabled_currencies': ['VND', 'USD', 'EUR'],
                'notification_preferences': {},
                'appearance': {},
            }
        )
        .execute()
    )
    if not created.data:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to initialize user settings')

    return created.data[0]


def _validate_appearance(appearance: dict[str, Any]) -> None:
    theme_variant = appearance.get('themeVariant')
    if theme_variant is not None and theme_variant not in ALLOWED_THEME_VARIANTS:
        raise_api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Invalid theme variant')

    glass_intensity = appearance.get('glassIntensity')
    if glass_intensity is not None and glass_intensity not in ALLOWED_GLASS_INTENSITY:
        raise_api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Invalid glass intensity')

    animation_level = appearance.get('animationLevel')
    if animation_level is not None and animation_level not in ALLOWED_ANIMATION_LEVEL:
        raise_api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Invalid animation level')


@router.get('/me')
def get_my_settings(request: Request):
    user_id = request.state.user_id
    settings = _ensure_user_settings(user_id)

    return {
        'default_currency': settings.get('default_currency', 'VND'),
        'enabled_currencies': settings.get('enabled_currencies') or ['VND', 'USD', 'EUR'],
        'notification_preferences': settings.get('notification_preferences') or {},
        'appearance': settings.get('appearance') or {},
    }


@router.patch('/me')
def update_my_settings(request: Request, payload: SettingsPatchInput):
    user_id = request.state.user_id
    current = _ensure_user_settings(user_id)

    update_payload: dict[str, Any] = {}

    if payload.appearance is not None:
        _validate_appearance(payload.appearance)
        merged_appearance = {**(current.get('appearance') or {}), **payload.appearance}
        update_payload['appearance'] = merged_appearance

    if payload.notification_preferences is not None:
        merged_notification_preferences = {
            **(current.get('notification_preferences') or {}),
            **payload.notification_preferences,
        }
        update_payload['notification_preferences'] = merged_notification_preferences

    if payload.default_currency is not None:
        update_payload['default_currency'] = payload.default_currency.upper()

    if payload.enabled_currencies is not None:
        update_payload['enabled_currencies'] = [currency.upper() for currency in payload.enabled_currencies]

    if not update_payload:
        raise_api_error(status.HTTP_400_BAD_REQUEST, 'No settings fields to update')

    updated = (
        supabase_admin.table('user_settings')
        .update(update_payload)
        .eq('user_id', user_id)
        .execute()
    )

    if not updated.data:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to update settings')

    record = updated.data[0]
    return {
        'default_currency': record.get('default_currency', 'VND'),
        'enabled_currencies': record.get('enabled_currencies') or ['VND', 'USD', 'EUR'],
        'notification_preferences': record.get('notification_preferences') or {},
        'appearance': record.get('appearance') or {},
    }
