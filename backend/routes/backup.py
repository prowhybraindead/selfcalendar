from datetime import datetime
from typing import Any

from fastapi import APIRouter, Request, status
from pydantic import BaseModel, Field

from services.activity import log_activity
from supabase_client import supabase_admin
from utils.errors import raise_api_error

router = APIRouter(prefix='/backup', tags=['backup'])


class ImportBackupInput(BaseModel):
    settings: dict[str, Any] | None = None
    subscriptions: list[dict[str, Any]] = Field(default_factory=list)
    events: list[dict[str, Any]] = Field(default_factory=list)
    replace_existing: bool = True


def _current_settings(user_id: str) -> dict[str, Any]:
    settings = (
        supabase_admin.table('user_settings')
        .select('default_currency,enabled_currencies,notification_preferences,appearance')
        .eq('user_id', user_id)
        .limit(1)
        .execute()
    )
    if settings.data:
        return settings.data[0]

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


@router.get('/export')
def export_all_data(request: Request):
    user_id = request.state.user_id

    subscriptions = (
        supabase_admin.table('subscriptions')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', desc=False)
        .execute()
    )
    events = (
        supabase_admin.table('timeline_events')
        .select('*')
        .eq('user_id', user_id)
        .eq('is_subscription_event', False)
        .order('event_date', desc=False)
        .execute()
    )

    settings = _current_settings(user_id)

    return {
        'version': '1.0.0',
        'exported_at': datetime.utcnow().isoformat() + 'Z',
        'settings': {
            'appearance': settings.get('appearance') or {},
            'notifications': settings.get('notification_preferences') or {},
            'default_currency': settings.get('default_currency', 'VND'),
            'enabled_currencies': settings.get('enabled_currencies') or ['VND', 'USD', 'EUR'],
        },
        'subscriptions': subscriptions.data or [],
        'events': events.data or [],
    }


@router.post('/import')
def import_all_data(request: Request, payload: ImportBackupInput):
    user_id = request.state.user_id

    if len(payload.subscriptions) > 2000 or len(payload.events) > 5000:
        raise_api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Import payload is too large')

    if payload.replace_existing:
        supabase_admin.table('timeline_events').delete().eq('user_id', user_id).execute()
        supabase_admin.table('subscriptions').delete().eq('user_id', user_id).execute()
        supabase_admin.table('activity_log').delete().eq('user_id', user_id).execute()

    subscriptions_to_insert = []
    for item in payload.subscriptions:
        try:
            amount = float(item.get('amount', 0))
            cycle_value = int(item.get('cycle_value', 1))
        except (TypeError, ValueError):
            raise_api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Invalid subscription payload in import file')

        subscriptions_to_insert.append(
            {
                'user_id': user_id,
                'name': item.get('name', 'Untitled Subscription'),
                'currency': str(item.get('currency', 'VND')).upper(),
                'amount': amount,
                'start_date': item.get('start_date'),
                'cycle_value': cycle_value,
                'cycle_type': item.get('cycle_type', 'month'),
                'payment_method': item.get('payment_method'),
                'description': item.get('description'),
                'reminder_offsets': item.get('reminder_offsets') or [],
                'next_renew_date': item.get('next_renew_date'),
            }
        )

    events_to_insert = []
    for item in payload.events:
        events_to_insert.append(
            {
                'user_id': user_id,
                'title': item.get('title', 'Untitled Event'),
                'event_date': item.get('event_date'),
                'event_time': item.get('event_time'),
                'category': item.get('category'),
                'description': item.get('description'),
                'reminder_offsets': item.get('reminder_offsets') or [],
                'is_subscription_event': False,
                'subscription_id': None,
            }
        )

    if subscriptions_to_insert:
        supabase_admin.table('subscriptions').insert(subscriptions_to_insert).execute()

    if events_to_insert:
        supabase_admin.table('timeline_events').insert(events_to_insert).execute()

    current_settings = _current_settings(user_id)
    incoming_settings = payload.settings or {}
    appearance = incoming_settings.get('appearance') if isinstance(incoming_settings.get('appearance'), dict) else {}
    notifications = incoming_settings.get('notifications') if isinstance(incoming_settings.get('notifications'), dict) else {}

    supabase_admin.table('user_settings').update(
        {
            'appearance': {**(current_settings.get('appearance') or {}), **appearance},
            'notification_preferences': {
                **(current_settings.get('notification_preferences') or {}),
                **notifications,
            },
            'default_currency': str(incoming_settings.get('default_currency', current_settings.get('default_currency', 'VND'))).upper(),
            'enabled_currencies': [
                str(currency).upper() for currency in (incoming_settings.get('enabled_currencies') or current_settings.get('enabled_currencies') or ['VND', 'USD', 'EUR'])
            ],
        }
    ).eq('user_id', user_id).execute()

    log_activity(user_id, 'import', 'backup', None, 'Imported backup payload')

    return {
        'ok': True,
        'imported': {
            'subscriptions': len(subscriptions_to_insert),
            'events': len(events_to_insert),
        },
    }
