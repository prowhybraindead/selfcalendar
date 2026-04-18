from datetime import timedelta

from fastapi import APIRouter, Request

from supabase_client import supabase_admin
from utils.dates import utc_now

router = APIRouter(prefix='/dashboard', tags=['dashboard'])


@router.get('/summary')
async def dashboard_summary(request: Request):
    user_id = request.state.user_id
    now = utc_now()
    now_iso = now.isoformat()
    in_30_days = (now + timedelta(days=30)).isoformat()

    subscriptions_res = (
        supabase_admin.table('subscriptions')
        .select('*')
        .eq('user_id', user_id)
        .order('next_renew_date', desc=False)
        .execute()
    )
    subscriptions = subscriptions_res.data or []

    upcoming_events_res = (
        supabase_admin.table('timeline_events')
        .select('*')
        .eq('user_id', user_id)
        .gte('event_date', now_iso)
        .lte('event_date', in_30_days)
        .order('event_date', desc=False)
        .execute()
    )

    settings_res = (
        supabase_admin.table('user_settings')
        .select('default_currency')
        .eq('user_id', user_id)
        .limit(1)
        .execute()
    )
    default_currency = (settings_res.data or [{'default_currency': 'VND'}])[0]['default_currency']

    monthly_total = 0.0
    totals_by_currency: dict[str, float] = {}
    next_expiring = None

    for item in subscriptions:
        currency = str(item['currency']).upper()
        amount = float(item['amount'])
        totals_by_currency[currency] = round(totals_by_currency.get(currency, 0.0) + amount, 2)
        if currency == default_currency:
            monthly_total += amount

        renew = item.get('next_renew_date')
        if renew and renew >= now_iso and next_expiring is None:
            next_expiring = item

    activity_res = (
        supabase_admin.table('activity_log')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', desc=True)
        .limit(6)
        .execute()
    )

    return {
        'quickStats': {
            'subscriptionsActive': len([s for s in subscriptions if (s.get('next_renew_date') or '') >= now_iso]),
            'upcomingEvents': len(upcoming_events_res.data or []),
        },
        'financialOverview': {
            'defaultCurrency': default_currency,
            'monthlyTotal': round(monthly_total, 2),
            'totalsByCurrency': totals_by_currency,
            'nextExpiring': next_expiring,
        },
        'recentActivity': activity_res.data or [],
    }
