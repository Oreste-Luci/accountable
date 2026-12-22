"""What happens to a deal when its stage changes. Today is 17 June 2026."""

from datetime import date, datetime

import pytest

from backend.app.sales.activities import service as activities_service

EXPECTED = "2026-08-01"
TODAY = "2026-06-17"


class Deal:
    """One deal, changed through the API."""

    def __init__(self, client, deal_id: int):
        self.client = client
        self.url = f"/api/deals/{deal_id}"

    def get(self) -> dict:
        return self.client.get(self.url).json()

    def move(self, stage: str) -> dict:
        return self.client.post(f"{self.url}/move", json={"stage": stage}).json()

    def save(self, **changes) -> dict:
        """Saves the form. It sends a probability or a close date only if one was typed."""
        deal = self.get()
        kept = ("name", "organization_id", "main_contact_id", "value", "stage")
        response = self.client.put(self.url, json={**{k: deal[k] for k in kept}, **changes})
        assert response.status_code == 200, response.json()
        return response.json()


@pytest.fixture
def deal(client, records) -> Deal:
    acme = records.organization()
    jane = records.contact(acme)
    return Deal(client, records.deal(acme, jane, close_date=date.fromisoformat(EXPECTED)))


@pytest.mark.parametrize(
    ("stage", "usual"),
    [("qualified", 20), ("proposal", 40), ("negotiation", 60), ("won", 100), ("lost", 0)],
)
def test_each_stage_sets_its_usual_probability(deal, stage, usual):
    assert deal.move(stage)["probability"] == usual
    assert deal.move("new")["probability"] == 10
    assert deal.save(stage=stage)["probability"] == usual


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(deal):
    assert deal.save(probability=35)["probability"] == 35
    assert deal.save(name="Renamed")["probability"] == 35
    assert deal.move("new")["probability"] == 35
    assert deal.move("qualified")["probability"] == 20


def test_stage_and_probability_typed_together(deal):
    assert deal.save(stage="proposal", probability=55)["probability"] == 55
    # The same number typed again is still the user's choice.
    assert deal.save(stage="negotiation", probability=55)["probability"] == 55


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_the_close_date_to_today(deal, stage):
    closed = deal.move(stage)
    assert (closed["close_date"], closed["expected_close_date"]) == (TODAY, EXPECTED)


def test_a_date_typed_in_the_same_save_wins(deal):
    closed = deal.save(stage="won", close_date="2026-06-10")
    assert (closed["close_date"], closed["expected_close_date"]) == ("2026-06-10", EXPECTED)


def test_moving_between_open_stages_keeps_the_date(deal):
    assert deal.move("proposal")["close_date"] == EXPECTED


def test_reopening_puts_the_old_date_back(deal):
    deal.move("won")
    reopened = deal.move("negotiation")
    assert (reopened["close_date"], reopened["expected_close_date"]) == (EXPECTED, None)


def test_reopening_after_won_then_lost_puts_the_old_date_back(deal, set_now):
    deal.move("won")
    set_now(datetime(2026, 6, 20, 9, 0))
    assert deal.move("lost")["close_date"] == "2026-06-20"
    assert deal.move("new")["close_date"] == EXPECTED


def test_reopening_keeps_a_date_that_was_edited(deal):
    deal.move("won")
    deal.save(close_date="2026-06-01")
    assert deal.move("new")["close_date"] == "2026-06-01"


def test_saving_the_same_date_does_not_count_as_editing_it(deal):
    deal.move("won")
    deal.save(close_date=TODAY)
    assert deal.move("new")["close_date"] == EXPECTED


def test_a_date_typed_when_reopening_wins(deal):
    deal.move("won")
    assert deal.save(stage="proposal", close_date="2026-09-09")["close_date"] == "2026-09-09"


def test_each_change_of_stage_adds_one_entry(deal, records):
    deal.move("qualified")
    deal.save(stage="won")
    deal.save(name="Renamed")
    deal.move("won")
    assert records.stage_changes(1) == [("new", "qualified"), ("qualified", "won")]


def test_a_move_within_a_column_changes_only_the_place(deal, records):
    before = deal.save(probability=33)
    other = records.deal(before["organization_id"], before["main_contact_id"], "Other")
    deal.client.post(f"{deal.url}/move", json={"stage": "new", "after_id": other})
    assert records.column("new") == ["Other", "Big deal"]
    assert deal.get() == before
    assert records.stage_changes(1) == []


def test_a_deal_added_straight_to_won(client, records):
    acme = records.organization()
    body = {
        "name": "Walk-in",
        "organization_id": acme,
        "main_contact_id": records.contact(acme),
        "stage": "won",
        "value": 900,
        "close_date": "2026-05-05",
    }
    added = client.post("/api/deals", json=body).json()
    assert (added["close_date"], added["probability"]) == ("2026-05-05", 100)
    assert records.stage_changes(added["id"]) == []


def test_nothing_is_saved_if_a_step_fails(deal, records, monkeypatch):
    before = deal.get()

    def fail(*_args):
        raise RuntimeError("The disk is full")

    monkeypatch.setattr(activities_service, "add_stage_change", fail)
    with pytest.raises(RuntimeError):
        deal.move("won")
    assert deal.get() == before
    assert records.column("new") == ["Big deal"]
    assert records.column("won") == []
