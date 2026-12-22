"""What the user can do with deals."""

from datetime import date

from sqlalchemy import (
    ColumnElement,
    Connection,
    Select,
    bindparam,
    case,
    delete,
    func,
    insert,
    select,
    update,
)

from backend.app.sales.activities import service as activities_service
from backend.app.sales.deals import rules
from backend.app.sales.deals.schemas import DealIn, DealMove, DealSort, DealUpdate, Stage
from backend.app.sales.tables import activities, contacts, deals, organizations
from backend.app.shared import clock
from backend.app.shared.errors import BlockedError, DeleteCheck, FieldError, NotFoundError
from backend.app.shared.listing import OPTIONS_SIZE, Direction, matching, read_page, sorted_by

WITH_NAMES = select(
    deals.c.id,
    deals.c.name,
    deals.c.stage,
    deals.c.value,
    deals.c.probability,
    deals.c.close_date,
    deals.c.expected_close_date,
    deals.c.organization_id,
    organizations.c.name.label("organization_name"),
    deals.c.main_contact_id,
    contacts.c.name.label("main_contact_name"),
).select_from(
    deals.join(organizations, deals.c.organization_id == organizations.c.id).join(
        contacts, deals.c.main_contact_id == contacts.c.id
    )
)

SORT_COLUMNS = {
    "name": deals.c.name,
    "organization": organizations.c.name,
    "main_contact": contacts.c.name,
    "stage": case({stage: place for place, stage in enumerate(rules.STAGES)}, value=deals.c.stage),
    "value": deals.c.value,
    "probability": deals.c.probability,
    "expected_revenue": deals.c.value * deals.c.probability,
    "close_date": deals.c.close_date,
}

SEARCH_COLUMNS = (deals.c.name, organizations.c.name, contacts.c.name)


# Reading


def _with_figures(row: dict) -> dict:
    """Adds what's worked out from the stored details."""
    return {
        **row,
        "expected_revenue": rules.expected_revenue(row["value"] * row["probability"]),
        "is_late": rules.is_late(row["stage"], row["close_date"], clock.today()),
    }


def read_deals(conn: Connection, query: Select) -> list[dict]:
    """Deals with their figures, from a query built on WITH_NAMES."""
    return [_with_figures(dict(row)) for row in conn.execute(query).mappings()]


def list_deals(
    conn: Connection, q: str, stage: Stage | None, sort: DealSort, direction: Direction, page: int
) -> dict:
    query = matching(WITH_NAMES, q, SEARCH_COLUMNS)
    if stage:
        query = query.where(deals.c.stage == stage)
    result = read_page(conn, sorted_by(query, SORT_COLUMNS[sort], direction, deals.c.id), page)
    return {**result, "items": [_with_figures(row) for row in result["items"]]}


def list_options(conn: Connection, q: str) -> list[dict]:
    """The first few matches by name, for a picker."""
    query = matching(WITH_NAMES, q, [deals.c.name])
    query = query.order_by(func.lower(deals.c.name), deals.c.id).limit(OPTIONS_SIZE)
    return [dict(row) for row in conn.execute(query).mappings()]


def list_summaries(conn: Connection, condition: ColumnElement[bool]) -> list[dict]:
    """The deals of one organization or contact, for its page."""
    return read_deals(
        conn, WITH_NAMES.where(condition).order_by(func.lower(deals.c.name), deals.c.id)
    )


def get_deal(conn: Connection, deal_id: int) -> dict:
    found = read_deals(conn, WITH_NAMES.where(deals.c.id == deal_id))
    if not found:
        raise NotFoundError("deal")
    return found[0]


# Checks


def _check_main_contact(conn: Connection, organization_id: int, main_contact_id: int) -> None:
    organization = conn.scalar(
        select(organizations.c.id).where(organizations.c.id == organization_id)
    )
    if organization is None:
        raise FieldError("organization_id", "Choose an organization that exists")
    works_at = conn.scalar(
        select(contacts.c.organization_id).where(contacts.c.id == main_contact_id)
    )
    if works_at != organization_id:
        raise FieldError("main_contact_id", "Choose a contact who works at this organization")


def _check_close_date(stage: str, close_date: date) -> None:
    if not rules.is_open(stage) and close_date > clock.today():
        raise FieldError("close_date", "A won or lost deal can't close in the future")


# Places in a stage column


def _column(conn: Connection, stage: str) -> list[int]:
    """The ids of a stage's deals, from the top."""
    query = (
        select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    )
    return list(conn.scalars(query))


def _number(conn: Connection, ids: list[int]) -> None:
    """Saves a column's order, as 0 to n-1 from the top."""
    if not ids:
        return
    conn.execute(
        update(deals)
        .where(deals.c.id == bindparam("deal_id"), deals.c.position != bindparam("place"))
        .values(position=bindparam("place")),
        [{"deal_id": deal_id, "place": place} for place, deal_id in enumerate(ids)],
    )


def _put_after(conn: Connection, deal_id: int, stage: str, after_id: int | None) -> None:
    """Puts a deal in its place in its column: after another deal, or at the top."""
    others = [other for other in _column(conn, stage) if other != deal_id]
    if after_id is None:
        place = 0
    elif after_id in others:
        place = others.index(after_id) + 1
    else:
        raise BlockedError("The board has changed since you opened it. Try the move again.")
    _number(conn, [*others[:place], deal_id, *others[place:]])


# Changing


def add_deal(conn: Connection, details: DealIn) -> dict:
    """Adds a deal at the top of its column."""
    _check_main_contact(conn, details.organization_id, details.main_contact_id)
    _check_close_date(details.stage, details.close_date)
    now = clock.now()
    values = details.model_dump()
    if details.probability is None:
        values["probability"] = rules.USUAL_PROBABILITY[details.stage]
    result = conn.execute(insert(deals).values(**values, position=0, created_at=now, updated_at=now))
    deal_id = result.inserted_primary_key[0]
    _put_after(conn, deal_id, details.stage, after_id=None)
    return get_deal(conn, deal_id)


def update_deal(conn: Connection, deal_id: int, details: DealUpdate) -> dict:
    deal = get_deal(conn, deal_id)
    _check_main_contact(conn, details.organization_id, details.main_contact_id)

    values = {
        "name": details.name,
        "organization_id": details.organization_id,
        "main_contact_id": details.main_contact_id,
        "value": details.value,
        "updated_at": clock.now(),
    }
    if details.stage != deal["stage"]:
        change_stage(
            conn,
            deal,
            details.stage,
            probability=details.probability,
            close_date=details.close_date,
        )
    else:
        if details.probability is not None:
            values["probability"] = details.probability
        if details.close_date is not None and details.close_date != deal["close_date"]:
            _check_close_date(details.stage, details.close_date)
            values["close_date"] = details.close_date
            # A date set by hand on a won or lost deal is the one to keep.
            values["expected_close_date"] = None
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id)


def change_stage(
    conn: Connection,
    deal: dict,
    new_stage: str,
    *,
    after_id: int | None = None,
    probability: int | None = None,
    close_date: date | None = None,
) -> None:
    """Moves a deal to another stage, with everything that goes with it.

    This is the only place a deal's stage changes. The probability and the close date are
    given only if the user typed them.
    """
    if close_date is not None:
        _check_close_date(new_stage, close_date)
    new_close_date, expected_close_date = rules.dates_after_stage_change(
        old_stage=deal["stage"],
        new_stage=new_stage,
        close_date=deal["close_date"],
        expected_close_date=deal["expected_close_date"],
        typed_date=close_date,
        today=clock.today(),
    )
    if probability is None:
        probability = rules.USUAL_PROBABILITY[new_stage]
    conn.execute(
        update(deals)
        .where(deals.c.id == deal["id"])
        .values(
            stage=new_stage,
            probability=probability,
            close_date=new_close_date,
            expected_close_date=expected_close_date,
            updated_at=clock.now(),
        )
    )
    _put_after(conn, deal["id"], new_stage, after_id)
    _number(conn, _column(conn, deal["stage"]))
    activities_service.add_stage_change(conn, deal["id"], deal["stage"], new_stage)


def move_deal(conn: Connection, deal_id: int, move: DealMove) -> dict:
    """Puts a deal in a place on the board, in its own column or another."""
    deal = get_deal(conn, deal_id)
    if move.stage == deal["stage"]:
        _put_after(conn, deal_id, move.stage, move.after_id)
    else:
        change_stage(conn, deal, move.stage, after_id=move.after_id)
    return get_deal(conn, deal_id)


# Deleting


def check_delete(conn: Connection, deal_id: int) -> DeleteCheck:
    """Nothing blocks deleting a deal. This counts the activities that would go with it."""
    get_deal(conn, deal_id)
    query = select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
    return DeleteCheck(activity_count=conn.scalar(query))


def delete_deal(conn: Connection, deal_id: int) -> None:
    """Deletes a deal. The database deletes its activities and stage changes with it."""
    deal = get_deal(conn, deal_id)
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    _number(conn, _column(conn, deal["stage"]))
