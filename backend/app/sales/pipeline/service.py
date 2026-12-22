"""The pipeline board. It only reads deals. Moving one is up to the deals module."""

from datetime import timedelta

from sqlalchemy import Connection, or_

from backend.app.sales.deals import rules
from backend.app.sales.deals.service import WITH_NAMES, read_deals
from backend.app.sales.tables import deals
from backend.app.shared import clock

# Older won and lost deals are left off the board, or those columns would grow forever.
DAYS_SHOWN_AFTER_CLOSING = 90


def _totals(cards: list[dict]) -> dict:
    return {
        "count": len(cards),
        "value": sum(card["value"] for card in cards),
        "expected_revenue": rules.expected_revenue(
            sum(card["value"] * card["probability"] for card in cards)
        ),
    }


def get_board(conn: Connection) -> dict:
    oldest_shown = clock.today() - timedelta(days=DAYS_SHOWN_AFTER_CLOSING)
    query = WITH_NAMES.where(
        or_(deals.c.stage.in_(rules.OPEN_STAGES), deals.c.close_date >= oldest_shown)
    ).order_by(deals.c.position, deals.c.id)

    columns: dict[str, list[dict]] = {stage: [] for stage in rules.STAGES}
    for deal in read_deals(conn, query):
        columns[deal["stage"]].append(deal)

    open_deals = [deal for stage in rules.OPEN_STAGES for deal in columns[stage]]
    return {
        "open_deals": {
            **_totals(open_deals),
            "late": sum(deal["is_late"] for deal in open_deals),
        },
        "columns": [
            {"stage": stage, "cards": cards, **_totals(cards)} for stage, cards in columns.items()
        ],
    }
