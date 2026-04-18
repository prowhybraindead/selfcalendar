from datetime import timedelta

import httpx

from utils.dates import utc_now

SUPPORTED_SYMBOLS = ['USD', 'EUR', 'GBP', 'JPY', 'VND', 'KRW', 'CNY', 'AUD']
_CACHE_KEY = 'currency_rates'
_cache: dict[str, dict] = {}


async def get_currency_rates(force_refresh: bool = False) -> dict:
    now = utc_now()
    cached = _cache.get(_CACHE_KEY)

    if not force_refresh and cached and cached['expires_at'] > now:
        return cached['data']

    symbols_csv = ','.join(SUPPORTED_SYMBOLS)
    async with httpx.AsyncClient(timeout=12.0) as client:
        latest_res = await client.get(
            f'https://api.frankfurter.app/latest?from=USD&to={symbols_csv}'
        )
        latest_res.raise_for_status()
        latest_data = latest_res.json()

        points: list[dict] = []
        for days_ago in range(6, -1, -1):
            day = (now - timedelta(days=days_ago)).strftime('%Y-%m-%d')
            day_res = await client.get(
                f'https://api.frankfurter.app/{day}?from=USD&to={symbols_csv}'
            )
            day_res.raise_for_status()
            points.append(day_res.json())

    rates = latest_data.get('rates', {})
    series = {}
    for symbol in SUPPORTED_SYMBOLS:
        values = []
        for p in points:
            values.append(float((p.get('rates') or {}).get(symbol, 0)))

        current = float(rates.get(symbol, 0))
        previous = values[-2] if len(values) > 1 else current
        change_pct = 0.0 if previous == 0 else ((current - previous) / previous) * 100

        series[symbol] = {
            'symbol': symbol,
            'rate': current,
            'changePct': round(change_pct, 4),
            'sparkline': values,
        }

    payload = {
        'base': 'USD',
        'updatedAt': latest_data.get('date'),
        'items': [series[s] for s in SUPPORTED_SYMBOLS],
    }

    _cache[_CACHE_KEY] = {
        'data': payload,
        'expires_at': now + timedelta(minutes=30),
    }
    return payload
