"""Where deals go in their columns."""

from concurrent.futures import ThreadPoolExecutor
from datetime import date

import pytest


class Board:
    """Four deals, A to D, in New, and two in Proposal."""

    def __init__(self, client, records):
        self.client = client
        self.records = records
        self.acme = records.organization()
        self.jane = records.contact(self.acme)
        self.ids = {name: self.add(name) for name in "ABCD"}
        self.ids |= {name: self.add(name, stage="proposal") for name in "PQ"}

    def add(self, name: str, **values) -> int:
        return self.records.deal(self.acme, self.jane, name, **values)

    def move(self, name: str, stage: str, after: str | None = None):
        body = {"stage": stage}
        if after:
            body["after_id"] = self.ids[after]
        return self.client.post(f"/api/deals/{self.ids[name]}/move", json=body)

    def column(self, stage: str) -> str:
        return "".join(self.records.column(stage))

    def details(self, **changes) -> dict:
        return {
            "name": "N",
            "organization_id": self.acme,
            "main_contact_id": self.jane,
            "value": 1,
            "close_date": "2026-06-17",
            **changes,
        }


@pytest.fixture
def board(client, records) -> Board:
    return Board(client, records)


@pytest.mark.parametrize(
    ("name", "after", "result"),
    [
        ("D", "A", "ADBC"),
        ("A", "C", "BCAD"),
        ("C", None, "CABD"),
        ("B", "D", "ACDB"),
        ("B", "A", "ABCD"),
    ],
    ids=["up", "down", "to the top", "to the end", "where it already was"],
)
def test_moving_within_a_column(board, name, after, result):
    assert board.move(name, "new", after).status_code == 200
    assert board.column("new") == result


@pytest.mark.parametrize(("after", "result"), [(None, "BPQ"), ("P", "PBQ"), ("Q", "PQB")])
def test_moving_to_another_column(board, after, result):
    board.move("B", "proposal", after)
    assert board.column("proposal") == result
    assert board.column("new") == "ACD"


def test_moving_into_an_empty_column(board):
    board.move("B", "negotiation")
    assert board.column("negotiation") == "B"
    assert board.column("new") == "ACD"


def test_moving_into_a_column_with_deals_the_board_hides(board):
    """A card dropped below the last one showing goes right below it, above the hidden ones."""
    long_ago = date(2025, 1, 1)
    board.ids["R"] = board.add("R", stage="won")
    board.ids["X"] = board.add("X", stage="won", close_date=long_ago)
    board.ids["S"] = board.add("S", stage="won")
    board.move("A", "won", after="R")
    assert board.column("won") == "RAXS"


def test_a_stage_changed_from_the_form_goes_to_the_top(board):
    body = board.details(name="C", stage="proposal")
    board.client.put(f"/api/deals/{board.ids['C']}", json=body)
    assert board.column("proposal") == "CPQ"
    assert board.column("new") == "ABD"


def test_a_new_deal_goes_to_the_top(board):
    board.client.post("/api/deals", json=board.details(stage="proposal"))
    assert board.column("proposal") == "NPQ"


def test_moving_after_a_deal_that_has_gone_is_refused(board):
    board.client.delete(f"/api/deals/{board.ids['P']}")
    response = board.move("A", "proposal", after="P")
    assert response.status_code == 409
    assert "changed" in response.json()["detail"]
    assert board.column("new") == "ABCD"
    assert board.column("proposal") == "Q"


def test_moving_after_a_deal_in_another_column_or_itself_is_refused(board):
    assert board.move("A", "proposal", after="B").status_code == 409
    assert board.move("A", "new", after="A").status_code == 409
    assert board.column("new") == "ABCD"


def test_moves_at_the_same_time_leave_both_columns_in_order(board):
    moves = [("A", "proposal"), ("P", "new"), ("B", "proposal"), ("Q", "new"), ("C", "proposal")]
    with ThreadPoolExecutor(max_workers=5) as pool:
        responses = list(pool.map(lambda move: board.move(*move), moves))
    assert [response.status_code for response in responses] == [200] * 5
    assert sorted(board.column("proposal")) == ["A", "B", "C"]
    assert sorted(board.column("new")) == ["D", "P", "Q"]
