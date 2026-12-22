"""What the dashboard is made of."""

from datetime import date

from pydantic import BaseModel

from backend.app.sales.activities.schemas import ActivityOut
from backend.app.sales.deals.schemas import Stage


class StageValue(BaseModel):
    stage: Stage
    value: int


class OpenPipeline(BaseModel):
    count: int
    value: int
    expected_revenue: int
    stages: list[StageValue]


class Month(BaseModel):
    """What was won in one month."""

    # The first day of the month.
    month: date
    revenue: int
    deals: int


class Won(BaseModel):
    this_month: int
    last_12_months: int
    months: list[Month]


class FunnelStage(StageValue):
    """The deals that got at least as far as a stage."""

    count: int


class FollowUps(BaseModel):
    """What's overdue or due soon, and how many are due after that."""

    due: list[ActivityOut]
    last_day: date
    later: int


class Dashboard(BaseModel):
    open_deals: OpenPipeline
    won: Won
    funnel: list[FunnelStage]
    follow_ups: FollowUps
    recent: list[ActivityOut]
