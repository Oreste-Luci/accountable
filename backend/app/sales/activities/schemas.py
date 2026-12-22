"""What goes in and out for activities."""

from datetime import date, datetime
from typing import Annotated, Literal, Self

from pydantic import AfterValidator, BaseModel, model_validator

from backend.app.sales.deals.schemas import Stage
from backend.app.shared.fields import LongText, RecordId

LoggedKind = Literal["note", "call", "email"]
Kind = Literal["note", "call", "email", "stage_change"]


def _as_local_time(moment: datetime) -> datetime:
    """Everything is stored in this computer's own time, to the second."""
    if moment.tzinfo:
        moment = moment.astimezone().replace(tzinfo=None)
    return moment.replace(microsecond=0)


LocalTime = Annotated[datetime, AfterValidator(_as_local_time)]


class ActivityUpdate(BaseModel):
    kind: LoggedKind
    description: LongText
    happened_at: LocalTime
    follow_up_date: date | None = None


class ActivityIn(ActivityUpdate):
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None

    @model_validator(mode="after")
    def belongs_to_one_record(self) -> Self:
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Choose a contact or a deal")
        return self


class FollowUp(BaseModel):
    done: bool


class ActivityRecord(BaseModel):
    """The contact or deal an activity is for."""

    type: Literal["contact", "deal"]
    id: int
    name: str
    organization_name: str


class ActivityOut(BaseModel):
    id: int
    kind: Kind
    description: str | None
    happened_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    from_stage: Stage | None
    to_stage: Stage | None
    record: ActivityRecord
