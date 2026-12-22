import threading
import time
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, insert, inspect, select, update
from sqlalchemy.exc import IntegrityError

from backend.app import main
from backend.app.main import app, prepare_database
from backend.app.sales import sample_data
from backend.app.sales.tables import activities, contacts, deals, organizations
from backend.app.shared import clock, database

TABLES = (organizations, contacts, deals, activities)


def count(table) -> int:
    with database.reading() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def test_a_new_database_is_created_and_filled(database_file):
    assert not database_file.exists()
    with TestClient(app, base_url="http://127.0.0.1") as client:
        assert client.get("/api/health").json()["status"] == "ok"
    assert all(count(table) > 0 for table in TABLES)


def test_an_interrupted_first_start_is_done_again(monkeypatch):
    really_fill = sample_data.fill

    def fill_then_fail(conn):
        really_fill(conn)
        raise KeyboardInterrupt

    with monkeypatch.context() as patch:
        patch.setattr(main.sample_data, "fill", fill_then_fail)
        with pytest.raises(KeyboardInterrupt):
            prepare_database()

    with database.reading() as conn:
        assert inspect(conn).get_table_names() == []
    prepare_database()
    assert count(deals) == 60


def test_a_database_emptied_by_the_user_stays_empty():
    prepare_database()
    with database.writing() as conn:
        for table in reversed(TABLES):
            conn.execute(delete(table))
    prepare_database()
    assert all(count(table) == 0 for table in TABLES)


def test_changes_are_still_there_after_a_restart():
    with TestClient(app, base_url="http://127.0.0.1"):
        with database.writing() as conn:
            conn.execute(
                update(organizations).where(organizations.c.id == 1).values(name="Renamed Ltd")
            )
    database.engine_for(database.database_path()).dispose()

    with TestClient(app, base_url="http://127.0.0.1"), database.reading() as conn:
        name = conn.scalar(select(organizations.c.name).where(organizations.c.id == 1))
    assert name == "Renamed Ltd"


def test_two_writes_at_once_wait_for_each_other():
    """Both add one to the same number. If they overlapped, one addition would be lost."""
    prepare_database()
    with database.writing() as conn:
        conn.execute(update(deals).where(deals.c.id == 1).values(value=0))
    started = threading.Barrier(2)

    def add_one():
        started.wait()
        with database.writing() as conn:
            value = conn.scalar(select(deals.c.value).where(deals.c.id == 1))
            time.sleep(0.1)
            conn.execute(update(deals).where(deals.c.id == 1).values(value=value + 1))

    threads = [threading.Thread(target=add_one) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()

    with database.reading() as conn:
        assert conn.scalar(select(deals.c.value).where(deals.c.id == 1)) == 2


@pytest.mark.parametrize("owners", [{}, {"contact_id": 1, "deal_id": 1}])
def test_an_activity_belongs_to_a_contact_or_a_deal_never_both(owners):
    prepare_database()
    now = clock.now()
    with pytest.raises(IntegrityError), database.writing() as conn:
        conn.execute(
            insert(activities).values(
                kind="note", description="x", happened_at=now, created_at=now, updated_at=now, **owners
            )
        )


def test_a_record_cannot_point_at_one_that_does_not_exist(empty_database):
    now = clock.now()
    with pytest.raises(IntegrityError), database.writing() as conn:
        conn.execute(
            insert(deals).values(
                name="Orphan", organization_id=999, main_contact_id=999, stage="new", value=1,
                probability=10, close_date=date(2026, 7, 1), position=0, created_at=now, updated_at=now,
            )
        )  # fmt: skip
