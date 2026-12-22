"""What goes in and out for contacts."""

from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, StringConstraints

from backend.app.sales.deals.schemas import DealSummary
from backend.app.shared.fields import Name, OptionalText, RecordId

Status = Literal["lead", "qualified", "customer"]
ContactSort = Literal["name", "job_title", "organization", "email", "phone", "status"]

# Something, an @, and a domain with a dot in it. The contact form checks the same.
EMAIL_PATTERN = r"^([^\s@]+@[^\s@]+\.[^\s@]+)?$"
OptionalEmail = Annotated[
    Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=200, pattern=EMAIL_PATTERN)
    ]
    | None,
    AfterValidator(lambda text: text or None),
]


class ContactIn(BaseModel):
    name: Name
    organization_id: RecordId
    email: OptionalEmail = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status = "lead"


class ContactSummary(BaseModel):
    """A contact in the short table on an organization's page."""

    id: int
    name: str
    job_title: str | None
    status: Status


class ContactRow(ContactSummary):
    email: str | None
    phone: str | None
    organization_id: int
    organization_name: str


class ContactOut(ContactRow):
    deals: list[DealSummary]


class ContactOption(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
