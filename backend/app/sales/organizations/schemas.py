"""What goes in and out for organizations."""

from typing import Literal

from pydantic import BaseModel

from backend.app.sales.contacts.schemas import ContactSummary
from backend.app.sales.deals.schemas import DealSummary
from backend.app.shared.fields import Name, OptionalLongText, OptionalText

OrganizationSort = Literal["name", "industry", "website"]


class OrganizationIn(BaseModel):
    name: Name
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalLongText = None


class OrganizationRow(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None


class OrganizationOut(OrganizationRow):
    contacts: list[ContactSummary]
    deals: list[DealSummary]


class OrganizationOption(BaseModel):
    id: int
    name: str
