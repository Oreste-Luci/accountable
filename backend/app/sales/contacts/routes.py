"""Web requests for contacts."""

from typing import Annotated

from fastapi import APIRouter, Query

from backend.app.sales.contacts import service
from backend.app.sales.contacts.schemas import (
    ContactIn,
    ContactOption,
    ContactOut,
    ContactRow,
    ContactSort,
    Status,
)
from backend.app.shared import database
from backend.app.shared.errors import DeleteCheck
from backend.app.shared.fields import LARGEST_ID, PathId
from backend.app.shared.listing import Direction, Page, PageNumber, Search

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("", response_model=Page[ContactRow])
def list_contacts(
    q: Search = "",
    status: Status | None = None,
    sort: ContactSort = "name",
    dir: Direction = "asc",
    page: PageNumber = 1,
):
    with database.reading() as conn:
        return service.list_contacts(conn, q, status, sort, dir, page)


# Before the {contact_id} routes, so that "options" isn't read as an id.
@router.get("/options", response_model=list[ContactOption])
def list_options(
    q: Search = "", organization_id: Annotated[int | None, Query(le=LARGEST_ID)] = None
):
    with database.reading() as conn:
        return service.list_options(conn, q, organization_id)


@router.post("", response_model=ContactOut, status_code=201)
def add_contact(details: ContactIn):
    with database.writing() as conn:
        return service.add_contact(conn, details)


@router.get("/{contact_id}", response_model=ContactOut)
def get_contact(contact_id: PathId):
    with database.reading() as conn:
        return service.get_contact(conn, contact_id)


@router.put("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: PathId, details: ContactIn):
    with database.writing() as conn:
        return service.update_contact(conn, contact_id, details)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: PathId) -> None:
    with database.writing() as conn:
        service.delete_contact(conn, contact_id)


@router.get("/{contact_id}/delete-check", response_model=DeleteCheck)
def check_delete(contact_id: PathId):
    with database.reading() as conn:
        return service.check_delete(conn, contact_id)
