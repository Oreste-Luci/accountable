"""What the user can do with organizations."""

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.app.sales.contacts import service as contacts_service
from backend.app.sales.deals import service as deals_service
from backend.app.sales.organizations.schemas import OrganizationIn, OrganizationSort
from backend.app.sales.tables import deals, organizations
from backend.app.shared import clock
from backend.app.shared.errors import BlockedError, Blocker, DeleteCheck, NotFoundError
from backend.app.shared.listing import OPTIONS_SIZE, Direction, matching, read_page, sorted_by

COLUMNS = (
    organizations.c.id,
    organizations.c.name,
    organizations.c.website,
    organizations.c.industry,
    organizations.c.notes,
)


def list_organizations(
    conn: Connection, q: str, sort: OrganizationSort, direction: Direction, page: int
) -> dict:
    query = matching(
        select(*COLUMNS),
        q,
        [organizations.c.name, organizations.c.website, organizations.c.industry],
    )
    query = sorted_by(query, organizations.c[sort], direction, organizations.c.id)
    return read_page(conn, query, page)


def list_options(conn: Connection, q: str) -> list[dict]:
    """The first few matches by name, for a picker."""
    query = matching(select(organizations.c.id, organizations.c.name), q, [organizations.c.name])
    query = query.order_by(func.lower(organizations.c.name), organizations.c.id).limit(OPTIONS_SIZE)
    return [dict(row) for row in conn.execute(query).mappings()]


def get_organization(conn: Connection, organization_id: int) -> dict:
    """An organization with its contacts and deals."""
    row = conn.execute(select(*COLUMNS).where(organizations.c.id == organization_id)).mappings().first()
    if row is None:
        raise NotFoundError("organization")
    return {
        **row,
        "contacts": contacts_service.list_summaries(conn, organization_id),
        "deals": deals_service.list_summaries(conn, deals.c.organization_id == organization_id),
    }


def add_organization(conn: Connection, details: OrganizationIn) -> dict:
    now = clock.now()
    result = conn.execute(
        insert(organizations).values(**details.model_dump(), created_at=now, updated_at=now)
    )
    return get_organization(conn, result.inserted_primary_key[0])


def update_organization(conn: Connection, organization_id: int, details: OrganizationIn) -> dict:
    conn.execute(
        update(organizations)
        .where(organizations.c.id == organization_id)
        .values(**details.model_dump(), updated_at=clock.now())
    )
    return get_organization(conn, organization_id)


def check_delete(conn: Connection, organization_id: int) -> DeleteCheck:
    """The contacts and deals that would stop this organization being deleted."""
    organization = get_organization(conn, organization_id)
    return DeleteCheck(
        blocking=[
            *(Blocker(type="contact", id=c["id"], name=c["name"]) for c in organization["contacts"]),
            *(Blocker(type="deal", id=d["id"], name=d["name"]) for d in organization["deals"]),
        ]
    )


def delete_organization(conn: Connection, organization_id: int) -> None:
    name = get_organization(conn, organization_id)["name"]
    blocking = check_delete(conn, organization_id).blocking
    if blocking:
        raise BlockedError(
            f"{name} can't be deleted while it has contacts or deals. Move or delete these first:",
            blocking,
        )
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))
