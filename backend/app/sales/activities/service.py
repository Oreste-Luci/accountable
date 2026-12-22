"""What the user can do with activities."""

from sqlalchemy import Connection, Select, delete, insert, or_, select, update

from backend.app.sales.activities.schemas import ActivityIn, ActivityUpdate
from backend.app.sales.tables import STAGE_CHANGE, activities, contacts, deals, organizations
from backend.app.shared import clock
from backend.app.shared.errors import BlockedError, FieldError, NotFoundError

# An activity belongs to a contact or a deal, so one of these two is always empty.
WITH_RECORD = (
    select(
        activities.c.id,
        activities.c.kind,
        activities.c.description,
        activities.c.happened_at,
        activities.c.follow_up_date,
        activities.c.follow_up_done,
        activities.c.from_stage,
        activities.c.to_stage,
        activities.c.contact_id,
        activities.c.deal_id,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
        organizations.c.name.label("organization_name"),
    )
    .select_from(activities)
    .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
    .outerjoin(deals, activities.c.deal_id == deals.c.id)
    .join(
        organizations,
        or_(
            contacts.c.organization_id == organizations.c.id,
            deals.c.organization_id == organizations.c.id,
        ),
    )
)

NEWEST_FIRST = (activities.c.happened_at.desc(), activities.c.id.desc())


# Reading


def read_activities(conn: Connection, query: Select) -> list[dict]:
    """Activities with the record each one is for, from a query built on WITH_RECORD."""
    found = []
    for row in conn.execute(query).mappings():
        is_for_deal = row["deal_id"] is not None
        record = {
            "type": "deal" if is_for_deal else "contact",
            "id": row["deal_id"] if is_for_deal else row["contact_id"],
            "name": row["deal_name"] if is_for_deal else row["contact_name"],
            "organization_name": row["organization_name"],
        }
        found.append({**row, "record": record})
    return found


def get_activity(conn: Connection, activity_id: int) -> dict:
    found = read_activities(conn, WITH_RECORD.where(activities.c.id == activity_id))
    if not found:
        raise NotFoundError("activity")
    return found[0]


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    """A deal's activities and stage changes, newest first."""
    if conn.scalar(select(deals.c.id).where(deals.c.id == deal_id)) is None:
        raise NotFoundError("deal")
    return read_activities(
        conn, WITH_RECORD.where(activities.c.deal_id == deal_id).order_by(*NEWEST_FIRST)
    )


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """What was logged on a contact, and on the deals where they're the main contact."""
    if conn.scalar(select(contacts.c.id).where(contacts.c.id == contact_id)) is None:
        raise NotFoundError("contact")
    query = WITH_RECORD.where(
        or_(activities.c.contact_id == contact_id, deals.c.main_contact_id == contact_id),
        activities.c.kind != STAGE_CHANGE,
    )
    return read_activities(conn, query.order_by(*NEWEST_FIRST))


# Changing


def log_activity(conn: Connection, details: ActivityIn) -> dict:
    for field, table in (("contact_id", contacts), ("deal_id", deals)):
        record_id = getattr(details, field)
        if record_id is None:
            continue
        if conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None:
            raise FieldError(field, "Choose a contact or deal that exists")
    now = clock.now()
    result = conn.execute(
        insert(activities).values(**details.model_dump(), created_at=now, updated_at=now)
    )
    return get_activity(conn, result.inserted_primary_key[0])


def _get_logged(conn: Connection, activity_id: int) -> dict:
    """An activity the user logged. The app's own stage changes are left alone."""
    activity = get_activity(conn, activity_id)
    if activity["kind"] == STAGE_CHANGE:
        raise BlockedError("Stage changes are kept by the app, so they can't be changed.")
    return activity


def update_activity(conn: Connection, activity_id: int, details: ActivityUpdate) -> dict:
    activity = _get_logged(conn, activity_id)
    # A new date is a new follow-up, and with no date there's nothing to be done.
    done = activity["follow_up_done"] and details.follow_up_date == activity["follow_up_date"]
    conn.execute(
        update(activities)
        .where(activities.c.id == activity_id)
        .values(**details.model_dump(), follow_up_done=done, updated_at=clock.now())
    )
    return get_activity(conn, activity_id)


def finish_follow_up(conn: Connection, activity_id: int, done: bool) -> dict:
    """Marks a follow-up done, or not done after all."""
    activity = _get_logged(conn, activity_id)
    if activity["follow_up_date"] is None:
        raise BlockedError("This activity has no follow-up.")
    conn.execute(
        update(activities)
        .where(activities.c.id == activity_id)
        .values(follow_up_done=done, updated_at=clock.now())
    )
    return get_activity(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    _get_logged(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))


def add_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str) -> None:
    """The entry the app adds by itself when a deal moves to another stage."""
    now = clock.now()
    conn.execute(
        insert(activities).values(
            kind=STAGE_CHANGE,
            deal_id=deal_id,
            from_stage=from_stage,
            to_stage=to_stage,
            happened_at=now,
            created_at=now,
            updated_at=now,
        )
    )
