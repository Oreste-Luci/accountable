from datetime import datetime

import pytest


@pytest.fixture
def acme(records) -> int:
    return records.organization("Acme Ltd")


@pytest.fixture
def jane(records, acme) -> int:
    return records.contact(acme, "Jane Smith")


@pytest.fixture
def details(acme, jane) -> dict:
    return {
        "name": "Big deal",
        "organization_id": acme,
        "main_contact_id": jane,
        "value": 12_345,
        "close_date": "2026-07-01",
    }


def names(response) -> list[str]:
    return [item["name"] for item in response.json()["items"]]


def problem_field(response) -> str:
    assert response.status_code == 422
    return response.json()["detail"][0]["loc"][-1]


def test_add_and_read(client, details):
    added = client.post("/api/deals", json=details)
    assert added.status_code == 201
    assert added.json() == {
        **details,
        "id": 1,
        "stage": "new",
        "probability": 10,
        "expected_revenue": 1_235,
        "expected_close_date": None,
        "is_late": False,
        "organization_name": "Acme Ltd",
        "main_contact_name": "Jane Smith",
    }
    assert client.get("/api/deals/1").json() == added.json()


@pytest.mark.parametrize(
    "field", ["name", "organization_id", "main_contact_id", "value", "close_date"]
)
def test_required_fields(client, details, field):
    del details[field]
    assert problem_field(client.post("/api/deals", json=details)) == field


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("value", -1),
        ("value", 10.5),
        ("value", 1_000_000_001),
        ("probability", -1),
        ("probability", 101),
        ("close_date", "soon"),
        ("stage", "maybe"),
        ("organization_id", 999),
        ("main_contact_id", 999),
    ],
)
def test_limits(client, details, field, value):
    assert problem_field(client.post("/api/deals", json={**details, field: value})) == field


def test_the_edges_of_the_limits_are_allowed(client, details):
    for probability in (0, 100):
        body = {**details, "value": 0, "probability": probability}
        assert client.post("/api/deals", json=body).json()["probability"] == probability


def test_the_main_contact_must_work_at_the_organization(client, records, details):
    other = records.organization("Other")
    bo = records.contact(other, "Bo")

    wrong = {**details, "main_contact_id": bo}
    assert problem_field(client.post("/api/deals", json=wrong)) == "main_contact_id"

    deal = client.post("/api/deals", json=details).json()["id"]
    body = {**details, "stage": "new", "organization_id": other}
    assert problem_field(client.put(f"/api/deals/{deal}", json=body)) == "main_contact_id"

    both = {**body, "main_contact_id": bo}
    assert client.put(f"/api/deals/{deal}", json=both).json()["organization_name"] == "Other"


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_a_closed_deal_cannot_close_in_the_future(client, records, details, stage):
    tomorrow = {**details, "stage": stage, "close_date": "2026-06-18"}
    assert problem_field(client.post("/api/deals", json=tomorrow)) == "close_date"

    today = {**details, "stage": stage, "close_date": "2026-06-17"}
    deal = client.post("/api/deals", json=today).json()["id"]
    assert problem_field(client.put(f"/api/deals/{deal}", json=tomorrow)) == "close_date"


def test_late_means_open_with_a_close_date_before_today(client, records, acme, jane, set_now):
    for stage in ("new", "negotiation", "won", "lost"):
        records.deal(acme, jane, stage, stage=stage)

    def late():
        items = client.get("/api/deals").json()["items"]
        return {item["name"] for item in items if item["is_late"]}

    assert late() == set()
    set_now(datetime(2026, 6, 18, 0, 0, 1))
    assert late() == {"new", "negotiation"}


def test_search_looks_in_each_field(client, records, acme, jane):
    other = records.organization("Harbour Books")
    bo = records.contact(other, "Bo Diaz")
    records.deal(acme, jane, "Scanners")
    records.deal(other, bo, "Kiosks")

    def search(text):
        return names(client.get("/api/deals", params={"q": text}))

    assert search("SCAN") == ["Scanners"]
    assert search("harbour") == ["Kiosks"]
    assert search("jane") == ["Scanners"]


def test_sorting(client, records, acme, jane):
    records.deal(acme, jane, "b", stage="won", value=100, close_date=datetime(2026, 3, 1).date())
    records.deal(acme, jane, "A", stage="new", value=500, close_date=datetime(2026, 8, 1).date())
    records.deal(acme, jane, "c", stage="proposal", value=200)

    def ordered(sort, direction="asc"):
        return names(client.get("/api/deals", params={"sort": sort, "dir": direction}))

    assert ordered("name") == ["A", "b", "c"]
    assert ordered("stage") == ["A", "c", "b"]
    assert ordered("stage", "desc") == ["b", "c", "A"]
    assert ordered("value") == ["b", "c", "A"]
    # 100 at 100%, 500 at 10% and 200 at 40%.
    assert ordered("expected_revenue", "desc") == ["b", "c", "A"]
    assert ordered("close_date") == ["b", "c", "A"]


def test_the_stage_filter_works_together_with_search(client, records, acme, jane):
    records.deal(acme, jane, "Old win", stage="won")
    records.deal(acme, jane, "New win", stage="won")
    records.deal(acme, jane, "New try")

    def search(**params):
        return names(client.get("/api/deals", params=params))

    assert search(stage="won") == ["New win", "Old win"]
    assert search(stage="won", q="new") == ["New win"]
    assert search(stage="lost") == []


def test_options_for_pickers(client, records, acme, jane):
    deal = records.deal(acme, jane, "Scanners")
    records.deal(acme, jane, "Kiosks")
    assert client.get("/api/deals/options", params={"q": "scan"}).json() == [
        {"id": deal, "name": "Scanners", "organization_name": "Acme Ltd"}
    ]


def test_deleting_removes_its_activities_and_stage_entries(client, records, acme, jane):
    deal, other = records.deal(acme, jane, "First"), records.deal(acme, jane, "Second")
    records.activity(deal_id=deal)
    records.activity(deal_id=other)
    client.post(f"/api/deals/{deal}/move", json={"stage": "qualified"})
    client.post(f"/api/deals/{deal}/move", json={"stage": "new"})

    check = client.get(f"/api/deals/{deal}/delete-check").json()
    assert check == {"blocking": [], "activity_count": 3}
    assert client.delete(f"/api/deals/{deal}").status_code == 204
    assert client.get(f"/api/deals/{deal}").status_code == 404
    assert records.count_activities() == 1
    assert records.column("new") == ["Second"]


def test_one_that_does_not_exist(client, details):
    assert client.get("/api/deals/999").status_code == 404
    assert client.delete("/api/deals/999").status_code == 404
    assert client.put("/api/deals/999", json={**details, "stage": "new"}).status_code == 404
    assert client.post("/api/deals/999/move", json={"stage": "won"}).status_code == 404
