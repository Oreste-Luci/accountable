from datetime import datetime

import pytest


@pytest.fixture
def acme(records) -> int:
    return records.organization("Acme Ltd")


@pytest.fixture
def jane(records, acme) -> int:
    return records.contact(acme, "Jane")


@pytest.fixture
def deal(records, acme, jane) -> int:
    return records.deal(acme, jane, "Big deal")


def at(day: int, hour: int = 9) -> datetime:
    return datetime(2026, 6, day, hour)


def texts(client, path: str) -> list[str]:
    return [entry["description"] for entry in client.get(f"/api/{path}/timeline").json()]


def test_newest_first_by_when_it_happened(client, records, jane, deal):
    """Not by when it was logged. Entries at the same moment show the latest one logged first."""
    records.activity(contact_id=jane, description="middle", happened_at=at(5))
    records.activity(contact_id=jane, description="oldest", happened_at=at(1))
    records.activity(deal_id=deal, description="newest", happened_at=at(9))
    records.activity(contact_id=jane, description="also middle", happened_at=at(5))
    assert texts(client, f"contacts/{jane}") == ["newest", "also middle", "middle", "oldest"]


def test_a_deals_activities_show_on_its_main_contacts_timeline(client, records, acme, jane, deal):
    bo = records.contact(acme, "Bo")
    records.activity(deal_id=deal, description="on the deal")
    records.activity(contact_id=jane, description="on Jane")
    records.activity(contact_id=bo, description="on Bo")

    assert texts(client, f"contacts/{jane}") == ["on Jane", "on the deal"]
    assert texts(client, f"contacts/{bo}") == ["on Bo"]
    assert texts(client, f"deals/{deal}") == ["on the deal"]

    entry = client.get(f"/api/contacts/{jane}/timeline").json()[1]
    assert entry["record"] == {
        "type": "deal",
        "id": deal,
        "name": "Big deal",
        "organization_name": "Acme Ltd",
    }


def test_stage_changes_show_on_the_deal_only(client, jane, deal):
    client.post(f"/api/deals/{deal}/move", json={"stage": "proposal"})
    [entry] = client.get(f"/api/deals/{deal}/timeline").json()
    assert (entry["kind"], entry["from_stage"], entry["to_stage"]) == (
        "stage_change",
        "new",
        "proposal",
    )
    assert entry["happened_at"] == "2026-06-17T10:30:00"
    assert client.get(f"/api/contacts/{jane}/timeline").json() == []


def test_activities_follow_the_deal_when_its_main_contact_changes(client, records, acme, jane, deal):
    bo = records.contact(acme, "Bo")
    records.activity(deal_id=deal, description="on the deal")
    body = {
        "name": "Big deal",
        "organization_id": acme,
        "main_contact_id": bo,
        "stage": "new",
        "value": 1,
    }
    client.put(f"/api/deals/{deal}", json=body)
    assert texts(client, f"contacts/{jane}") == []
    assert texts(client, f"contacts/{bo}") == ["on the deal"]


def test_one_that_does_not_exist(client):
    assert client.get("/api/contacts/999/timeline").status_code == 404
    assert client.get("/api/deals/999/timeline").status_code == 404
