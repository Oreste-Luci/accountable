from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from backend.app.main import app
from backend.app.sales.deals.rules import USUAL_PROBABILITY
from backend.app.sales.tables import activities, contacts, deals, metadata, organizations
from backend.app.shared import clock, database

# A Wednesday, in the middle of a month.
NOW = datetime(2026, 6, 17, 10, 30)

# The app only answers to this computer's own addresses.
ADDRESS = "http://127.0.0.1"


@pytest.fixture(autouse=True)
def database_file(tmp_path, monkeypatch):
    """Every test gets a database of its own, so none can reach the real one."""
    path = tmp_path / "pytest.test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    yield path
    database.engine_for(database.database_path()).dispose()


@pytest.fixture(autouse=True)
def set_now(monkeypatch):
    """Sets the clock. Call it in a test to move to another time."""

    def set_to(moment: datetime) -> None:
        monkeypatch.setattr(clock, "now", lambda: moment)

    set_to(NOW)
    return set_to


@pytest.fixture
def empty_database():
    with database.writing() as conn:
        metadata.create_all(conn)


@pytest.fixture
def client(empty_database):
    """The app on a database with no records in it."""
    with TestClient(app, base_url=ADDRESS) as test_client:
        yield test_client


class Records:
    """Adds records straight to the database, with sensible values for whatever isn't given."""

    def _add(self, table, **values) -> int:
        now = clock.now()
        with database.writing() as conn:
            result = conn.execute(insert(table).values(**{"created_at": now, "updated_at": now, **values}))
            return result.inserted_primary_key[0]

    def organization(self, name="Acme Ltd", **values) -> int:
        return self._add(organizations, name=name, **values)

    def contact(self, organization_id: int, name="Jane Smith", **values) -> int:
        return self._add(
            contacts, name=name, organization_id=organization_id, **{"status": "lead", **values}
        )

    def deal(self, organization_id: int, main_contact_id: int, name="Big deal", **values) -> int:
        """Goes at the end of its column unless a position is given."""
        stage = values.setdefault("stage", "new")
        with database.reading() as conn:
            in_column = conn.scalar(
                select(func.count()).select_from(deals).where(deals.c.stage == stage)
            )
        defaults = {
            "value": 10_000,
            "probability": USUAL_PROBABILITY[stage],
            "close_date": clock.today(),
            "position": in_column,
        }
        return self._add(
            deals,
            name=name,
            organization_id=organization_id,
            main_contact_id=main_contact_id,
            **{**defaults, **values},
        )

    def activity(self, **values) -> int:
        defaults = {"kind": "note", "description": "Talked", "happened_at": clock.now()}
        return self._add(activities, **{**defaults, **values})

    def count_activities(self) -> int:
        with database.reading() as conn:
            return conn.scalar(select(func.count()).select_from(activities))

    def stage_changes(self, deal_id: int) -> list[tuple[str, str]]:
        """A deal's stage changes as (from, to), oldest first."""
        query = (
            select(activities.c.from_stage, activities.c.to_stage)
            .where(activities.c.deal_id == deal_id, activities.c.kind == "stage_change")
            .order_by(activities.c.id)
        )
        with database.reading() as conn:
            return [tuple(row) for row in conn.execute(query)]

    def column(self, stage: str) -> list[str]:
        """The names in a stage column from the top, having checked there are no gaps."""
        query = select(deals.c.name, deals.c.position).where(deals.c.stage == stage)
        with database.reading() as conn:
            rows = conn.execute(query.order_by(deals.c.position)).all()
        assert [row.position for row in rows] == list(range(len(rows)))
        return [row.name for row in rows]


@pytest.fixture
def records(empty_database) -> Records:
    return Records()
