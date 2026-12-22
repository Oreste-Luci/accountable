"""What the pipeline board is made of."""

from pydantic import BaseModel

from backend.app.sales.deals.schemas import DealOut, Stage


class Totals(BaseModel):
    count: int
    value: int
    expected_revenue: int


class OpenTotals(Totals):
    late: int


class BoardColumn(Totals):
    """One stage, with its cards from the top. The totals are for the cards shown."""

    stage: Stage
    cards: list[DealOut]


class Board(BaseModel):
    open_deals: OpenTotals
    columns: list[BoardColumn]
