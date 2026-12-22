"""The business rules for deals, as plain functions."""

from collections.abc import Iterable
from datetime import date

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = STAGES[4:]

USUAL_PROBABILITY = {
    "new": 10,
    "qualified": 20,
    "proposal": 40,
    "negotiation": 60,
    "won": 100,
    "lost": 0,
}


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date, today: date) -> bool:
    """A deal is late if it's still open after its close date."""
    return is_open(stage) and close_date < today


def stages_reached(stage: str, visited: Iterable[str]) -> tuple[str, ...]:
    """The stages a deal has got to, from New up to the furthest one.

    `visited` is every stage in its history. Going back, or being lost, doesn't take away a
    stage it reached. It counts for Won only while it's won. A deal that was won and isn't any
    more got as far as Negotiation.
    """
    if stage == "won":
        return (*OPEN_STAGES, "won")
    furthest = 0
    for seen in (stage, *visited):
        if seen == "won":
            return OPEN_STAGES
        if is_open(seen):
            furthest = max(furthest, OPEN_STAGES.index(seen))
    return OPEN_STAGES[: furthest + 1]


def expected_revenue(value_times_probability: int) -> int:
    """Expected revenue in whole dollars, with half a dollar rounding up.

    Takes one deal's value times its probability, or the sum of that over many deals. Totals
    are added up before they're rounded, so they're rounded only once.
    """
    return (value_times_probability + 50) // 100


def dates_after_stage_change(
    *,
    old_stage: str,
    new_stage: str,
    close_date: date,
    expected_close_date: date | None,
    typed_date: date | None,
    today: date,
) -> tuple[date, date | None]:
    """The close date and the remembered expected date, once a deal has changed stage.

    `typed_date` is a close date the user typed in the same save. It always wins.
    """
    if is_open(new_stage):
        # Reopened, or moved between open stages. Nothing needs remembering any more.
        return typed_date or expected_close_date or close_date, None
    if is_open(old_stage):
        return typed_date or today, close_date
    # From won to lost, or back. A date typed now replaces the remembered one.
    return typed_date or today, None if typed_date else expected_close_date
