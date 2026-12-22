"""Web requests for organizations."""

from fastapi import APIRouter

from backend.app.sales.organizations import service
from backend.app.sales.organizations.schemas import (
    OrganizationIn,
    OrganizationOption,
    OrganizationOut,
    OrganizationRow,
    OrganizationSort,
)
from backend.app.shared import database
from backend.app.shared.errors import DeleteCheck
from backend.app.shared.fields import PathId
from backend.app.shared.listing import Direction, Page, PageNumber, Search

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("", response_model=Page[OrganizationRow])
def list_organizations(
    q: Search = "", sort: OrganizationSort = "name", dir: Direction = "asc", page: PageNumber = 1
):
    with database.reading() as conn:
        return service.list_organizations(conn, q, sort, dir, page)


# Before the {organization_id} routes, so that "options" isn't read as an id.
@router.get("/options", response_model=list[OrganizationOption])
def list_options(q: Search = ""):
    with database.reading() as conn:
        return service.list_options(conn, q)


@router.post("", response_model=OrganizationOut, status_code=201)
def add_organization(details: OrganizationIn):
    with database.writing() as conn:
        return service.add_organization(conn, details)


@router.get("/{organization_id}", response_model=OrganizationOut)
def get_organization(organization_id: PathId):
    with database.reading() as conn:
        return service.get_organization(conn, organization_id)


@router.put("/{organization_id}", response_model=OrganizationOut)
def update_organization(organization_id: PathId, details: OrganizationIn):
    with database.writing() as conn:
        return service.update_organization(conn, organization_id, details)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: PathId) -> None:
    with database.writing() as conn:
        service.delete_organization(conn, organization_id)


@router.get("/{organization_id}/delete-check", response_model=DeleteCheck)
def check_delete(organization_id: PathId):
    with database.reading() as conn:
        return service.check_delete(conn, organization_id)
