"""Every figure is checked against a small set of deals worked out by hand.

Today is Wednesday 17 June 2026, so the 12 months are July 2025 to June 2026.
"""

from datetime import date, datetime

import pytest

from backend.app.sales.deals import rules


@pytest.fixture
def add(records):
    """Adds a deal for the one organization and contact these tests need."""
    organization = records.organization("Acme Ltd")
    contact = records.contact(organization, "Jane Smith")

    def add_deal(name: str = "Big deal", stage: str = "new", **values) -> int:
        return records.deal(organization, contact, name, stage=stage, **values)

    return add_deal


def dashboard(client) -> dict:
    return client.get("/api/dashboard").json()


def funnel(client) -> dict[str, tuple[int, int]]:
    """Value and number of deals by stage."""
    return {row["stage"]: (row["value"], row["count"]) for row in dashboard(client)["funnel"]}


def test_an_empty_database(client):
    result = dashboard(client)
    assert result["open_deals"] == {
        "count": 0,
        "value": 0,
        "expected_revenue": 0,
        "stages": [
            {"stage": stage, "value": 0} for stage in ("new", "qualified", "proposal", "negotiation")
        ],
    }
    assert (result["won"]["this_month"], result["won"]["last_12_months"]) == (0, 0)
    assert len(result["won"]["months"]) == 12
    assert all(month["revenue"] == month["deals"] == 0 for month in result["won"]["months"])
    assert funnel(client) == dict.fromkeys(rules.STAGES[:5], (0, 0))
    assert result["follow_ups"] == {"due": [], "last_day": "2026-07-01", "later": 0}
    assert result["recent"] == []


def test_open_pipeline(client, add):
    add(stage="new", value=12_345)
    add(stage="proposal", value=1_000)
    add(stage="proposal", value=2_000, probability=75)
    add(stage="won", value=50_000)
    add(stage="lost", value=70_000)
    # 1,234.50 + 400 + 1,500 = 3,134.50, which rounds up.
    assert dashboard(client)["open_deals"] == {
        "count": 3,
        "value": 15_345,
        "expected_revenue": 3_135,
        "stages": [
            {"stage": "new", "value": 12_345},
            {"stage": "qualified", "value": 0},
            {"stage": "proposal", "value": 3_000},
            {"stage": "negotiation", "value": 0},
        ],
    }


def test_won_by_month(client, add):
    add(stage="won", value=1, close_date=date(2025, 6, 30))  # A day too early
    add(stage="won", value=20, close_date=date(2025, 7, 1))  # The first day
    add(stage="won", value=300, close_date=date(2025, 12, 31))
    add(stage="won", value=4_000, close_date=date(2026, 6, 1))
    add(stage="won", value=50_000, close_date=date(2026, 6, 17))  # Today
    add(stage="lost", value=600_000, close_date=date(2026, 6, 2))
    add(stage="negotiation", value=7_000_000, close_date=date(2026, 6, 2))

    won = dashboard(client)["won"]
    assert won["this_month"] == 54_000
    assert won["last_12_months"] == 54_320
    assert [(month["month"], month["revenue"], month["deals"]) for month in won["months"]] == [
        ("2025-07-01", 20, 1),
        ("2025-08-01", 0, 0),
        ("2025-09-01", 0, 0),
        ("2025-10-01", 0, 0),
        ("2025-11-01", 0, 0),
        ("2025-12-01", 300, 1),
        ("2026-01-01", 0, 0),
        ("2026-02-01", 0, 0),
        ("2026-03-01", 0, 0),
        ("2026-04-01", 0, 0),
        ("2026-05-01", 0, 0),
        ("2026-06-01", 54_000, 2),
    ]


def test_winning_a_deal_changes_the_figures_at_once(client, add):
    deal = add(stage="negotiation", value=9_000, close_date=date(2026, 8, 1))
    assert dashboard(client)["open_deals"]["value"] == 9_000
    client.post(f"/api/deals/{deal}/move", json={"stage": "won"})
    result = dashboard(client)
    assert result["open_deals"]["value"] == 0
    assert result["won"]["this_month"] == 9_000
    assert funnel(client)["won"] == (9_000, 1)


@pytest.mark.parametrize(
    ("moves", "reached"),
    [
        ([], "new"),
        (["proposal"], "proposal"),
        (["proposal", "new"], "proposal"),  # Moved back
        (["qualified", "lost"], "qualified"),  # Lost
        (["lost"], "new"),
        (["won"], "won"),  # Straight to Won counts for every stage
        (["qualified", "won", "new"], "negotiation"),  # Won, then reopened
        (["won", "lost"], "negotiation"),
        (["won", "new", "won"], "won"),
    ],
)
def test_the_furthest_stage_a_deal_reached(client, add, moves, reached):
    deal = add(value=1_000)
    for stage in moves:
        client.post(f"/api/deals/{deal}/move", json={"stage": stage})
    stages = rules.STAGES[:5]
    up_to = stages.index(reached) + 1
    assert funnel(client) == {
        stage: (1_000, 1) if place < up_to else (0, 0) for place, stage in enumerate(stages)
    }


def test_a_deal_added_at_a_stage_has_no_history(client, add):
    add(stage="proposal", value=100)
    add(stage="lost", value=20)
    add(stage="won", value=3)
    assert funnel(client) == {
        "new": (123, 3),
        "qualified": (103, 2),
        "proposal": (103, 2),
        "negotiation": (3, 1),
        "won": (3, 1),
    }


def test_the_funnel_counts_deals_added_in_the_12_months(client, add):
    add(stage="won", value=1, created_at=datetime(2025, 6, 30, 23, 59))
    add(stage="won", value=20, created_at=datetime(2025, 7, 1))
    assert funnel(client)["new"] == (20, 1)


def test_follow_ups(client, records, add):
    deal = add("Big deal")

    def follow_up(text: str, due: date, **values) -> None:
        records.activity(deal_id=deal, description=text, follow_up_date=due, **values)

    follow_up("last day", date(2026, 7, 1))
    follow_up("a day later", date(2026, 7, 2))
    follow_up("much later", date(2026, 12, 1))
    follow_up("today", date(2026, 6, 17))
    follow_up("overdue", date(2026, 1, 5))
    follow_up("done", date(2026, 6, 18), follow_up_done=True)
    follow_up("done later", date(2026, 9, 1), follow_up_done=True)
    records.activity(deal_id=deal, description="no follow-up")

    result = dashboard(client)["follow_ups"]
    assert [entry["description"] for entry in result["due"]] == ["overdue", "today", "last day"]
    assert result["due"][0]["record"]["name"] == "Big deal"
    assert (result["last_day"], result["later"]) == ("2026-07-01", 2)


def test_the_10_newest_activities(client, records, add):
    deal = add()
    for day in range(1, 13):
        records.activity(deal_id=deal, description=str(day), happened_at=datetime(2026, 6, day))
    client.post(f"/api/deals/{deal}/move", json={"stage": "qualified"})

    recent = dashboard(client)["recent"]
    assert [entry["description"] for entry in recent] == [
        None,
        *[str(day) for day in range(12, 3, -1)],
    ]
    assert (recent[0]["from_stage"], recent[0]["to_stage"]) == ("new", "qualified")
