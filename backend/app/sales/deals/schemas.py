"""What goes in and out for deals."""

from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, Field

from backend.app.shared.fields import Name, RecordId

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
DealSort = Literal[
    "name",
    "organization",
    "main_contact",
    "stage",
    "value",
    "probability",
    "expected_revenue",
    "close_date",
]

Value = Annotated[int, Field(ge=0, le=1_000_000_000)]
Probability = Annotated[int, Field(ge=0, le=100)]


class DealIn(BaseModel):
    name: Name
    organization_id: RecordId
    main_contact_id: RecordId
    stage: Stage = "new"
    value: Value
    close_date: date
    # Left out, it's the usual one for the stage.
    probability: Probability | None = None


class DealUpdate(DealIn):
    stage: Stage
    # Sent only if the user typed one. Left out, it follows the stage.
    close_date: date | None = None


class DealMove(BaseModel):
    stage: Stage
    # The deal it goes after. Left out, it goes to the top of the column.
    after_id: RecordId | None = None


class DealSummary(BaseModel):
    """A deal in the short tables on other records' pages."""

    id: int
    name: str
    stage: Stage
    value: int
    close_date: date
    is_late: bool


class DealOut(DealSummary):
    probability: int
    expected_revenue: int
    expected_close_date: date | None
    organization_id: int
    organization_name: str
    main_contact_id: int
    main_contact_name: str


class DealOption(BaseModel):
    id: int
    name: str
    organization_name: str
