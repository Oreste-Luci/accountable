"""The dashboard's figures, worked out from the current data each time it's opened."""

from collections import defaultdict
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, func, select

from backend.app.sales.activities.service import NEWEST_FIRST, WITH_RECORD, read_activities
from backend.app.sales.deals import rules
from backend.app.sales.tables import STAGE_CHANGE, activities, deals
from backend.app.shared import clock

FOLLOW_UP_DAYS = 14
RECENT_ACTIVITIES = 10


def get_dashboard(conn: Connection) -> dict:
    today = clock.today()
    months = clock.last_12_months(today)
    return {
        "open_deals": _open_deals(conn),
        "won": _won(conn, months),
        "funnel": _funnel(conn, months[0]),
        "follow_ups": _follow_ups(conn, today),
        "recent": read_activities(
            conn, WITH_RECORD.order_by(*NEWEST_FIRST).limit(RECENT_ACTIVITIES)
        ),
    }


def _open_deals(conn: Connection) -> dict:
    query = (
        select(
            deals.c.stage,
            func.count().label("count"),
            func.sum(deals.c.value).label("value"),
            func.sum(deals.c.value * deals.c.probability).label("weighted"),
        )
        .where(deals.c.stage.in_(rules.OPEN_STAGES))
        .group_by(deals.c.stage)
    )
    rows = {row.stage: row for row in conn.execute(query)}
    return {
        "count": sum(row.count for row in rows.values()),
        "value": sum(row.value for row in rows.values()),
        "expected_revenue": rules.expected_revenue(sum(row.weighted for row in rows.values())),
        "stages": [
            {"stage": stage, "value": rows[stage].value if stage in rows else 0}
            for stage in rules.OPEN_STAGES
        ],
    }


def _won(conn: Connection, months: list[date]) -> dict:
    """Won deals by the month they closed in. Months with none are zero."""
    revenue: dict[date, int] = defaultdict(int)
    count: dict[date, int] = defaultdict(int)
    query = select(deals.c.close_date, deals.c.value).where(
        deals.c.stage == "won", deals.c.close_date >= months[0]
    )
    for close_date, value in conn.execute(query):
        month = close_date.replace(day=1)
        revenue[month] += value
        count[month] += 1
    return {
        "this_month": revenue[months[-1]],
        "last_12_months": sum(revenue[month] for month in months),
        "months": [
            {"month": month, "revenue": revenue[month], "deals": count[month]} for month in months
        ],
    }


def _funnel(conn: Connection, first_day: date) -> list[dict]:
    """How much value reached each stage, for deals added since the first day."""
    is_recent = deals.c.created_at >= datetime.combine(first_day, time.min)

    visited: dict[int, set[str]] = defaultdict(set)
    changes = (
        select(activities.c.deal_id, activities.c.from_stage, activities.c.to_stage)
        .join(deals, activities.c.deal_id == deals.c.id)
        .where(activities.c.kind == STAGE_CHANGE, is_recent)
    )
    for deal_id, from_stage, to_stage in conn.execute(changes):
        visited[deal_id].update((from_stage, to_stage))

    funnel = {stage: {"stage": stage, "value": 0, "count": 0} for stage in rules.STAGES[:5]}
    for deal in conn.execute(select(deals.c.id, deals.c.stage, deals.c.value).where(is_recent)):
        for stage in rules.stages_reached(deal.stage, visited[deal.id]):
            funnel[stage]["value"] += deal.value
            funnel[stage]["count"] += 1
    return list(funnel.values())


def _follow_ups(conn: Connection, today: date) -> dict:
    last_day = today + timedelta(days=FOLLOW_UP_DAYS)
    is_waiting = activities.c.follow_up_done.is_(False)
    due = WITH_RECORD.where(is_waiting, activities.c.follow_up_date <= last_day)
    later = (
        select(func.count())
        .select_from(activities)
        .where(is_waiting, activities.c.follow_up_date > last_day)
    )
    return {
        "due": read_activities(
            conn, due.order_by(activities.c.follow_up_date, activities.c.id)
        ),
        "last_day": last_day,
        "later": conn.scalar(later),
    }
