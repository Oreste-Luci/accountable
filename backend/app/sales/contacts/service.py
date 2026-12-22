"""What the user can do with contacts."""

from sqlalchemy import Connection, delete, func, insert, select, update

from backend.app.sales.contacts.schemas import ContactIn, ContactSort, Status
from backend.app.sales.deals import service as deals_service
from backend.app.sales.tables import activities, contacts, deals, organizations
from backend.app.shared import clock
from backend.app.shared.errors import (
    BlockedError,
    Blocker,
    DeleteCheck,
    FieldError,
    NotFoundError,
)
from backend.app.shared.listing import OPTIONS_SIZE, Direction, matching, read_page, sorted_by

WITH_ORGANIZATION = select(
    contacts.c.id,
    contacts.c.name,
    contacts.c.job_title,
    contacts.c.status,
    contacts.c.email,
    contacts.c.phone,
    contacts.c.organization_id,
    organizations.c.name.label("organization_name"),
).join_from(contacts, organizations)

SORT_COLUMNS = {
    "name": contacts.c.name,
    "job_title": contacts.c.job_title,
    "organization": organizations.c.name,
    "email": contacts.c.email,
    "phone": contacts.c.phone,
    "status": contacts.c.status,
}


def list_contacts(
    conn: Connection,
    q: str,
    status: Status | None,
    sort: ContactSort,
    direction: Direction,
    page: int,
) -> dict:
    query = matching(
        WITH_ORGANIZATION,
        q,
        [
            contacts.c.name,
            contacts.c.email,
            contacts.c.phone,
            contacts.c.job_title,
            organizations.c.name,
        ],
    )
    if status:
        query = query.where(contacts.c.status == status)
    return read_page(conn, sorted_by(query, SORT_COLUMNS[sort], direction, contacts.c.id), page)


def list_options(conn: Connection, q: str, organization_id: int | None) -> list[dict]:
    """The first few matches by name, for a picker. Can be limited to one organization."""
    query = matching(WITH_ORGANIZATION, q, [contacts.c.name])
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    query = query.order_by(func.lower(contacts.c.name), contacts.c.id).limit(OPTIONS_SIZE)
    return [dict(row) for row in conn.execute(query).mappings()]


def list_summaries(conn: Connection, organization_id: int) -> list[dict]:
    """The contacts at one organization, for its page."""
    query = (
        select(contacts.c.id, contacts.c.name, contacts.c.job_title, contacts.c.status)
        .where(contacts.c.organization_id == organization_id)
        .order_by(func.lower(contacts.c.name), contacts.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def get_contact(conn: Connection, contact_id: int) -> dict:
    """A contact with the deals where they're the main contact."""
    row = conn.execute(WITH_ORGANIZATION.where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise NotFoundError("contact")
    return {**row, "deals": deals_service.list_summaries(conn, deals.c.main_contact_id == contact_id)}


def _check_organization(conn: Connection, organization_id: int) -> None:
    found = conn.scalar(select(organizations.c.id).where(organizations.c.id == organization_id))
    if found is None:
        raise FieldError("organization_id", "Choose an organization that exists")


def _deals_as_blockers(contact: dict) -> list[Blocker]:
    return [Blocker(type="deal", id=deal["id"], name=deal["name"]) for deal in contact["deals"]]


def add_contact(conn: Connection, details: ContactIn) -> dict:
    _check_organization(conn, details.organization_id)
    now = clock.now()
    result = conn.execute(
        insert(contacts).values(**details.model_dump(), created_at=now, updated_at=now)
    )
    return get_contact(conn, result.inserted_primary_key[0])


def update_contact(conn: Connection, contact_id: int, details: ContactIn) -> dict:
    contact = get_contact(conn, contact_id)
    _check_organization(conn, details.organization_id)
    if details.organization_id != contact["organization_id"] and contact["deals"]:
        raise BlockedError(
            f"{contact['name']} can't move to another organization while they're the main contact "
            "on these deals. Change the deals' main contact first:",
            _deals_as_blockers(contact),
        )
    conn.execute(
        update(contacts)
        .where(contacts.c.id == contact_id)
        .values(**details.model_dump(), updated_at=clock.now())
    )
    return get_contact(conn, contact_id)


def check_delete(conn: Connection, contact_id: int) -> DeleteCheck:
    """The deals that would stop this contact being deleted, and the activities that would go."""
    contact = get_contact(conn, contact_id)
    return DeleteCheck(
        blocking=_deals_as_blockers(contact),
        activity_count=conn.scalar(
            select(func.count()).select_from(activities).where(activities.c.contact_id == contact_id)
        ),
    )


def delete_contact(conn: Connection, contact_id: int) -> None:
    """Deletes a contact. The database deletes their activities with them."""
    contact = get_contact(conn, contact_id)
    if contact["deals"]:
        raise BlockedError(
            f"{contact['name']} can't be deleted while they're the main contact on a deal. "
            "Change the main contact on these deals first:",
            _deals_as_blockers(contact),
        )
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
