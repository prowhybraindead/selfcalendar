from typing import Literal
from datetime import datetime

from fastapi import APIRouter, Query, Request, status
from pydantic import BaseModel, Field

from services.activity import log_activity
from supabase_client import supabase_admin
from utils.dates import compute_next_renew_date, parse_iso_datetime, utc_now
from utils.errors import raise_api_error

router = APIRouter(prefix='/subscriptions', tags=['subscriptions'])


class SubscriptionInput(BaseModel):
    name: str = Field(min_length=1)
    currency: str = Field(min_length=3, max_length=8)
    amount: float = Field(gt=0)
    start_date: datetime
    cycle_value: int = Field(ge=1)
    cycle_type: Literal['day', 'month', 'year']
    payment_method: str | None = None
    description: str | None = None
    reminder_offsets: list[int] = Field(min_length=1)


class SubscriptionUpdate(BaseModel):
    name: str | None = None
    currency: str | None = None
    amount: float | None = Field(default=None, gt=0)
    start_date: datetime | None = None
    cycle_value: int | None = Field(default=None, ge=1)
    cycle_type: Literal['day', 'month', 'year'] | None = None
    payment_method: str | None = None
    description: str | None = None
    reminder_offsets: list[int] | None = None


def _status_for_record(item: dict) -> str:
    renew = item.get('next_renew_date')
    if not renew:
        return 'active'
    renew_dt = parse_iso_datetime(renew)
    now = utc_now()
    if renew_dt < now:
        return 'expired'
    if (renew_dt - now).days <= 3:
        return 'expiring_soon'
    return 'active'


def _sync_subscription_event(user_id: str, subscription: dict) -> None:
    renew_date = subscription.get('next_renew_date')
    if not renew_date:
        return

    payload = {
        'user_id': user_id,
        'title': f"Renew: {subscription['name']}",
        'event_date': renew_date,
        'event_time': None,
        'category': 'Subscription',
        'description': f"{subscription['currency']} {subscription['amount']} via {subscription.get('payment_method') or 'N/A'}",
        'reminder_offsets': subscription.get('reminder_offsets') or [],
        'is_subscription_event': True,
        'subscription_id': subscription['id'],
    }

    existing = (
        supabase_admin.table('timeline_events')
        .select('id')
        .eq('user_id', user_id)
        .eq('subscription_id', subscription['id'])
        .eq('is_subscription_event', True)
        .limit(1)
        .execute()
    )

    if existing.data:
        supabase_admin.table('timeline_events').update(payload).eq('id', existing.data[0]['id']).execute()
    else:
        supabase_admin.table('timeline_events').insert(payload).execute()


@router.get('')
def list_subscriptions(
    request: Request,
    status_filter: Literal['all', 'active', 'expiring_soon', 'expired'] = Query(default='all', alias='status'),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10000),
):
    user_id = request.state.user_id
    result = (
        supabase_admin.table('subscriptions')
        .select('*')
        .eq('user_id', user_id)
        .order('next_renew_date', desc=False)
        .range(offset, offset + limit - 1)
        .execute()
    )

    items = []
    for item in result.data or []:
        current_status = _status_for_record(item)
        if status_filter != 'all' and current_status != status_filter:
            continue
        item['status'] = current_status
        items.append(item)

    return {'items': items, 'pagination': {'limit': limit, 'offset': offset, 'count': len(items)}}


@router.post('', status_code=status.HTTP_201_CREATED)
def create_subscription(request: Request, payload: SubscriptionInput):
    user_id = request.state.user_id
    start_dt = payload.start_date
    # Keep renew date calculation on backend so all clients share one canonical billing schedule.
    next_renew_date = compute_next_renew_date(start_dt, payload.cycle_value, payload.cycle_type)

    data = {
        'user_id': user_id,
        'name': payload.name,
        'currency': payload.currency.upper(),
        'amount': payload.amount,
        'start_date': start_dt.isoformat(),
        'cycle_value': payload.cycle_value,
        'cycle_type': payload.cycle_type,
        'payment_method': payload.payment_method,
        'description': payload.description,
        'reminder_offsets': payload.reminder_offsets,
        'next_renew_date': next_renew_date.isoformat(),
    }

    created = supabase_admin.table('subscriptions').insert(data).execute()
    record = (created.data or [None])[0]
    if not record:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to create subscription')

    _sync_subscription_event(user_id, record)
    log_activity(user_id, 'create', 'subscription', record['id'], f"Created subscription '{record['name']}'")

    record['status'] = _status_for_record(record)
    return record


@router.patch('/{subscription_id}')
def update_subscription(subscription_id: str, request: Request, payload: SubscriptionUpdate):
    user_id = request.state.user_id

    current = (
        supabase_admin.table('subscriptions')
        .select('*')
        .eq('id', subscription_id)
        .eq('user_id', user_id)
        .limit(1)
        .execute()
    )
    if not current.data:
        raise_api_error(status.HTTP_404_NOT_FOUND, 'Subscription not found')

    merged = {**current.data[0], **{k: v for k, v in payload.model_dump().items() if v is not None}}

    if payload.start_date is not None or payload.cycle_type is not None or payload.cycle_value is not None:
        start_dt = parse_iso_datetime(str(merged['start_date']))
        merged['next_renew_date'] = compute_next_renew_date(
            start_dt,
            int(merged['cycle_value']),
            str(merged['cycle_type']),
        ).isoformat()

    update_payload = {
        'name': merged['name'],
        'currency': str(merged['currency']).upper(),
        'amount': merged['amount'],
        'start_date': parse_iso_datetime(str(merged['start_date'])).isoformat(),
        'cycle_value': merged['cycle_value'],
        'cycle_type': merged['cycle_type'],
        'payment_method': merged.get('payment_method'),
        'description': merged.get('description'),
        'reminder_offsets': merged.get('reminder_offsets') or [],
        'next_renew_date': merged.get('next_renew_date'),
    }

    updated = (
        supabase_admin.table('subscriptions')
        .update(update_payload)
        .eq('id', subscription_id)
        .eq('user_id', user_id)
        .execute()
    )

    record = (updated.data or [None])[0]
    if not record:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to update subscription')

    _sync_subscription_event(user_id, record)
    log_activity(user_id, 'update', 'subscription', record['id'], f"Updated subscription '{record['name']}'")

    record['status'] = _status_for_record(record)
    return record


@router.delete('/{subscription_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_subscription(subscription_id: str, request: Request):
    user_id = request.state.user_id

    current = (
        supabase_admin.table('subscriptions')
        .select('id,name')
        .eq('id', subscription_id)
        .eq('user_id', user_id)
        .limit(1)
        .execute()
    )
    if not current.data:
        raise_api_error(status.HTTP_404_NOT_FOUND, 'Subscription not found')

    supabase_admin.table('subscriptions').delete().eq('id', subscription_id).eq('user_id', user_id).execute()
    log_activity(user_id, 'delete', 'subscription', subscription_id, f"Deleted subscription '{current.data[0]['name']}'")
    return None
