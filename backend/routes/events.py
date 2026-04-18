from datetime import datetime

from fastapi import APIRouter, Query, Request, status
from pydantic import BaseModel, Field

from services.activity import log_activity
from supabase_client import supabase_admin
from utils.dates import parse_iso_datetime, utc_now
from utils.errors import raise_api_error

router = APIRouter(tags=['events'])


class EventInput(BaseModel):
    title: str = Field(min_length=1)
    event_date: datetime
    event_time: str | None = None
    category: str | None = None
    description: str | None = None
    reminder_offsets: list[int] = Field(default_factory=list)


class EventUpdate(BaseModel):
    title: str | None = None
    event_date: datetime | None = None
    event_time: str | None = None
    category: str | None = None
    description: str | None = None
    reminder_offsets: list[int] | None = None


@router.get('/events')
def list_events(
    request: Request,
    from_date: datetime | None = Query(default=None),
    to_date: datetime | None = Query(default=None),
    limit: int = Query(default=120, ge=1, le=300),
    offset: int = Query(default=0, ge=0, le=10000),
):
    user_id = request.state.user_id

    query = supabase_admin.table('timeline_events').select('*').eq('user_id', user_id).order('event_date', desc=False)
    if from_date:
        query = query.gte('event_date', from_date.isoformat())
    if to_date:
        query = query.lte('event_date', to_date.isoformat())

    query = query.range(offset, offset + limit - 1)

    result = query.execute()
    return {'items': result.data or [], 'pagination': {'limit': limit, 'offset': offset, 'count': len(result.data or [])}}


@router.post('/events', status_code=status.HTTP_201_CREATED)
def create_event(request: Request, payload: EventInput):
    user_id = request.state.user_id
    data = {
        'user_id': user_id,
        'title': payload.title,
        'event_date': payload.event_date.isoformat(),
        'event_time': payload.event_time,
        'category': payload.category,
        'description': payload.description,
        'reminder_offsets': payload.reminder_offsets,
        'is_subscription_event': False,
    }

    created = supabase_admin.table('timeline_events').insert(data).execute()
    record = (created.data or [None])[0]
    if not record:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to create event')

    log_activity(user_id, 'create', 'event', record['id'], f"Created event '{record['title']}'")
    return record


@router.patch('/events/{event_id}')
def update_event(event_id: str, request: Request, payload: EventUpdate):
    user_id = request.state.user_id

    current = (
        supabase_admin.table('timeline_events')
        .select('*')
        .eq('id', event_id)
        .eq('user_id', user_id)
        .eq('is_subscription_event', False)
        .limit(1)
        .execute()
    )
    if not current.data:
        raise_api_error(status.HTTP_404_NOT_FOUND, 'Event not found')

    merged = {**current.data[0], **{k: v for k, v in payload.model_dump().items() if v is not None}}

    updated = (
        supabase_admin.table('timeline_events')
        .update(
            {
                'title': merged['title'],
                'event_date': parse_iso_datetime(str(merged['event_date'])).isoformat(),
                'event_time': merged.get('event_time'),
                'category': merged.get('category'),
                'description': merged.get('description'),
                'reminder_offsets': merged.get('reminder_offsets') or [],
            }
        )
        .eq('id', event_id)
        .eq('user_id', user_id)
        .execute()
    )

    record = (updated.data or [None])[0]
    if not record:
        raise_api_error(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Failed to update event')

    log_activity(user_id, 'update', 'event', record['id'], f"Updated event '{record['title']}'")
    return record


@router.delete('/events/{event_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: str, request: Request):
    user_id = request.state.user_id

    current = (
        supabase_admin.table('timeline_events')
        .select('id,title')
        .eq('id', event_id)
        .eq('user_id', user_id)
        .eq('is_subscription_event', False)
        .limit(1)
        .execute()
    )
    if not current.data:
        raise_api_error(status.HTTP_404_NOT_FOUND, 'Event not found')

    supabase_admin.table('timeline_events').delete().eq('id', event_id).eq('user_id', user_id).execute()
    log_activity(user_id, 'delete', 'event', event_id, f"Deleted event '{current.data[0]['title']}'")
    return None


@router.get('/timeline/past')
def get_timeline_past(
    request: Request,
    events_limit: int = Query(default=30, ge=1, le=100),
    events_offset: int = Query(default=0, ge=0, le=10000),
    activity_limit: int = Query(default=20, ge=1, le=100),
    activity_offset: int = Query(default=0, ge=0, le=10000),
):
    user_id = request.state.user_id
    now = utc_now().isoformat()

    events = (
        supabase_admin.table('timeline_events')
        .select('*')
        .eq('user_id', user_id)
        .lt('event_date', now)
        .order('event_date', desc=True)
        .range(events_offset, events_offset + events_limit - 1)
        .execute()
    )

    activities = (
        supabase_admin.table('activity_log')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', desc=True)
        .range(activity_offset, activity_offset + activity_limit - 1)
        .execute()
    )

    return {
        'events': events.data or [],
        'activity': activities.data or [],
        'pagination': {
            'events': {'limit': events_limit, 'offset': events_offset, 'count': len(events.data or [])},
            'activity': {'limit': activity_limit, 'offset': activity_offset, 'count': len(activities.data or [])},
        },
    }


@router.get('/activity')
def get_activity(
    request: Request,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10000),
):
    user_id = request.state.user_id
    result = (
        supabase_admin.table('activity_log')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return {'items': result.data or [], 'pagination': {'limit': limit, 'offset': offset, 'count': len(result.data or [])}}
