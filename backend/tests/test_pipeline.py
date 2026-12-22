from datetime import date, timedelta

import pytest

TODAY = date(2026, 6, 17)


@pytest.fixture
def add(records):
    """Adds a deal for the one organization and contact these tests need."""
    organization = records.organization("Acme Ltd")
    contact = records.contact(organization, "Jane Smith")

    def add_deal(name: str, stage: str = "new", **values) -> int:
        return records.deal(organization, contact, name, stage=stage, **values)

    return add_deal


def board(client) -> dict:
    return client.get("/api/pipeline").json()


def column(client, stage: str) -> dict:
    return next(found for found in board(client)["columns"] if found["stage"] == stage)


def names(client, stage: str) -> list[str]:
    return [card["name"] for card in column(client, stage)["cards"]]


def test_one_column_per_stage_in_order_even_when_empty(client):
    result = board(client)
    assert [found["stage"] for found in result["columns"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    ]
    assert result["open_deals"] == {"count": 0, "value": 0, "expected_revenue": 0, "late": 0}


def test_cards_are_in_their_places(client, add):
    add("second", position=1)
    add("third", position=2)
    add("first", position=0)
    assert names(client, "new") == ["first", "second", "third"]


def test_a_card_has_what_the_board_shows(client, add):
    add("Big deal", value=20_000, close_date=TODAY - timedelta(days=1))
    [card] = column(client, "new")["cards"]
    assert card["organization_name"] == "Acme Ltd"
    assert card["main_contact_name"] == "Jane Smith"
    assert (card["value"], card["probability"], card["close_date"], card["is_late"]) == (
        20_000,
        10,
        "2026-06-16",
        True,
    )


def test_column_and_board_totals(client, add):
    add("a", value=12_345)
    add("b", "qualified", value=1_000)
    add("c", "qualified", value=2_000, probability=50, close_date=TODAY - timedelta(days=3))
    add("d", "won", value=5_000)
    add("e", "lost", value=7_000)

    totals = {
        found["stage"]: (found["count"], found["value"], found["expected_revenue"])
        for found in board(client)["columns"]
    }
    assert totals == {
        # 1,234.50 rounds up. The frontend has a test for the same case.
        "new": (1, 12_345, 1_235),
        "qualified": (2, 3_000, 1_200),
        "proposal": (0, 0, 0),
        "negotiation": (0, 0, 0),
        "won": (1, 5_000, 5_000),
        "lost": (1, 7_000, 0),
    }
    assert board(client)["open_deals"] == {
        "count": 3,
        "value": 15_345,
        "expected_revenue": 2_435,
        "late": 1,
    }


def test_totals_are_rounded_once_after_adding_up(client, add):
    """Three times 33.30 is 99.90. Rounded one by one, it would come to 99."""
    for name in ("a", "b", "c"):
        add(name, value=333)
    assert column(client, "new")["expected_revenue"] == 100


def test_won_and_lost_show_the_last_90_days(client, add):
    for stage in ("won", "lost"):
        add("just in", stage, close_date=TODAY - timedelta(days=90))
        add("too old", stage, close_date=TODAY - timedelta(days=91))
        assert names(client, stage) == ["just in"]
        assert column(client, stage)["count"] == 1


def test_open_deals_show_however_old_they_are(client, add):
    add("old", close_date=date(2024, 1, 1))
    assert names(client, "new") == ["old"]


def test_a_card_stays_where_it_was_dropped(client, add):
    first = add("first", "won", close_date=TODAY)
    add("hidden", "won", close_date=TODAY - timedelta(days=200))
    add("last", "won", close_date=TODAY)
    moved = add("moved", "proposal")
    client.post(f"/api/deals/{moved}/move", json={"stage": "won", "after_id": first})
    assert names(client, "won") == ["first", "moved", "last"]
    assert names(client, "proposal") == []
