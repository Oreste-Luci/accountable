"""The one place that says what "now" and "today" are, so tests can set them."""

from datetime import date, datetime


def now() -> datetime:
    """This computer's local date and time, to the second."""
    return datetime.now().replace(microsecond=0)


def today() -> date:
    return now().date()


def last_12_months(today: date) -> list[date]:
    """The first day of each of the last 12 calendar months, oldest first, ending with this one."""
    this_month = today.year * 12 + today.month - 1
    return [date(m // 12, m % 12 + 1, 1) for m in range(this_month - 11, this_month + 1)]
