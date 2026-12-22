from collections import Counter
from datetime import datetime, timedelta

import pytest
from sqlalchemy import func, insert, select

from backend.app import reset
from backend.app.main import prepare_database
from backend.app.sales.deals.rules import CLOSED_STAGES, OPEN_STAGES, STAGES
from backend.app.sales.tables import activities, contacts, deals, metadata, organizations
from backend.app.shared import clock, database

TRICKY_DAYS = {
    "an ordinary day": datetime(2026, 6, 17, 10, 30),
    "1 January": datetime(2027, 1, 1, 10, 30),
    "29 February": datetime(2028, 2, 29, 10, 30),
    "a Sunday": datetime(2026, 12, 20, 10, 30),
    "a Monday": datetime(2026, 12, 21, 10, 30),
}


def rows(table) -> list:
    with database.reading() as conn:
        return conn.execute(select(table).order_by(table.c.id)).all()


@pytest.fixture(params=TRICKY_DAYS.values(), ids=TRICKY_DAYS.keys())
def today(request, set_now):
    set_now(request.param)
    prepare_database()
    return request.param.date()


def test_there_is_the_right_amount_of_everything(today):
    assert len(rows(organizations)) == 25
    assert len({row.industry for row in rows(organizations)}) == 6
    assert len(rows(contacts)) == 80
    assert len({row.name for row in rows(contacts)}) == 80
    assert len(rows(deals)) == 60

    statuses = Counter(row.status for row in rows(contacts))
    assert 35 <= statuses["lead"] <= 45
    assert 15 <= statuses["qualified"] <= 25
    assert 15 <= statuses["customer"] <= 25

    stages = Counter(row.stage for row in rows(deals))
    assert set(stages) == set(STAGES)
    assert sum(stages[stage] for stage in OPEN_STAGES) == 30
    assert stages["won"] == 20
    assert stages["lost"] == 10
    assert all(2_000 <= row.value <= 120_000 for row in rows(deals))

    logged = [row for row in rows(activities) if row.kind != "stage_change"]
    assert len(logged) == 200


def test_some_deals_are_late_and_some_follow_ups_are_due(today):
    late = [r for r in rows(deals) if r.stage in OPEN_STAGES and r.close_date < today]
    assert len(late) == 5

    waiting = [r.follow_up_date for r in rows(activities) if r.follow_up_date and not r.follow_up_done]
    assert len([due for due in waiting if due < today]) == 8
    assert len([due for due in waiting if today <= due <= today + timedelta(days=14)]) == 10
    assert len(waiting) == 18


def test_deals_were_won_in_every_one_of_the_last_12_months(today):
    won = {row.close_date.replace(day=1) for row in rows(deals) if row.stage == "won"}
    assert won == set(clock.last_12_months(today))
    assert all(row.close_date <= today for row in rows(deals) if row.stage in CLOSED_STAGES)


def test_every_main_contact_works_at_the_deals_organization(today):
    organization_of = {row.id: row.organization_id for row in rows(contacts)}
    assert all(organization_of[row.main_contact_id] == row.organization_id for row in rows(deals))


def test_every_deals_history_fits_its_stage(today):
    history = {row.id: [] for row in rows(deals)}
    for row in rows(activities):
        if row.kind == "stage_change":
            history[row.deal_id].append(row)

    for deal in rows(deals):
        changes = history[deal.id]
        stages = ["new", *(change.to_stage for change in changes)]
        assert stages[-1] == deal.stage
        assert [change.from_stage for change in changes] == stages[:-1]
        times = [deal.created_at, *(change.happened_at for change in changes)]
        assert times == sorted(times)
        assert times[-1].date() <= today
        if deal.stage in CLOSED_STAGES:
            assert times[-1].date() == deal.close_date


def test_nothing_happens_before_its_record_exists(today):
    deal_created = {row.id: row.created_at.date() for row in rows(deals)}
    contact_created = {row.id: row.created_at.date() for row in rows(contacts)}
    for row in rows(activities):
        if row.deal_id:
            assert row.happened_at.date() >= deal_created[row.deal_id]
        else:
            assert row.happened_at.date() >= contact_created[row.contact_id]
        assert row.happened_at.date() <= today
    for deal in rows(deals):
        assert deal.created_at.date() >= contact_created[deal.main_contact_id]


def test_positions_have_no_gaps_and_closed_deals_are_newest_first(today):
    for stage in STAGES:
        column = sorted((r for r in rows(deals) if r.stage == stage), key=lambda r: r.position)
        assert [row.position for row in column] == list(range(len(column)))
        if stage in CLOSED_STAGES:
            dates = [row.close_date for row in column]
            assert dates == sorted(dates, reverse=True)


def test_two_runs_on_the_same_day_match(today):
    first = [rows(table) for table in metadata.sorted_tables]
    assert reset.main(["--yes"]) == 0
    assert [rows(table) for table in metadata.sorted_tables] == first


# The reset command


@pytest.fixture
def changed_data():
    prepare_database()
    now = clock.now()
    with database.writing() as conn:
        conn.execute(insert(organizations).values(name="Added", created_at=now, updated_at=now))


def number_of_organizations() -> int:
    with database.reading() as conn:
        return conn.scalar(select(func.count()).select_from(organizations))


@pytest.mark.parametrize("answer", ["n", "", "no", "maybe"])
def test_the_reset_stops_unless_the_answer_is_yes(changed_data, monkeypatch, answer):
    monkeypatch.setattr("builtins.input", lambda question: answer)
    reset.main([])
    assert number_of_organizations() == 26


@pytest.mark.parametrize("answer", ["y", "Y", "yes"])
def test_the_reset_goes_ahead_on_yes(changed_data, monkeypatch, answer):
    asked = []
    monkeypatch.setattr("builtins.input", lambda question: asked.append(question) or answer)
    reset.main([])
    assert asked == ["This replaces all your data with the sample data. Continue? (y/N) "]
    assert number_of_organizations() == 25


def test_yes_skips_the_question(changed_data, monkeypatch):
    monkeypatch.setattr("builtins.input", lambda _: pytest.fail("It asked"))
    reset.main(["--yes"])
    assert number_of_organizations() == 25


def test_the_reset_works_when_there_is_no_database_yet(database_file):
    assert not database_file.exists()
    reset.main(["--yes"])
    assert number_of_organizations() == 25


def test_the_tests_own_reset_refuses_any_other_database(tmp_path, monkeypatch):
    path = tmp_path / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    assert reset.main(["--yes", "--only-test-database"]) == 1
    assert not path.exists()


def test_the_large_data_never_goes_in_the_database_in_use(changed_data, tmp_path, monkeypatch):
    large = tmp_path / "large.db"
    monkeypatch.setattr(reset, "LARGE_DATABASE", str(large))
    with monkeypatch.context() as patch:
        # Put back afterwards, because the command points the app at the large database.
        patch.setenv("ACCOUNTABLE_DB", str(database.database_path()))
        reset.main(["--large"])
        assert number_of_organizations() == 5_000
        database.engine_for(database.database_path()).dispose()
    assert number_of_organizations() == 26
