from datetime import UTC, datetime, timedelta
import calendar


def utc_now() -> datetime:
    return datetime.now(UTC)


def parse_iso_datetime(value: str) -> datetime:
    # Supports trailing Z from frontend ISO strings.
    return datetime.fromisoformat(value.replace('Z', '+00:00'))


def compute_next_renew_date(start_date: datetime, cycle_value: int, cycle_type: str, ref: datetime | None = None) -> datetime:
    reference = ref or utc_now()
    current = start_date

    if cycle_type == 'day':
        # Iterate to the first billing point strictly after 'reference'.
        delta = timedelta(days=cycle_value)
        while current <= reference:
            current += delta
        return current

    if cycle_type == 'month':
        # Month/year cycles require calendar-aware increments to avoid drift.
        while current <= reference:
            current = _add_months(current, cycle_value)
        return current

    if cycle_type == 'year':
        while current <= reference:
            current = _add_months(current, cycle_value * 12)
        return current

    raise ValueError('Invalid cycle type')


def _add_months(value: datetime, months: int) -> datetime:
    month = value.month - 1 + months
    year = value.year + month // 12
    month = month % 12 + 1
    day = min(value.day, calendar.monthrange(year, month)[1])
    return value.replace(year=year, month=month, day=day)
