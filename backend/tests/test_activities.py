from datetime import date

import pytest


@pytest.fixture
def jane(records) -> int:
    return records.contact(records.organization("Acme Ltd"), "Jane Smith")


@pytest.fixture
def deal(records, jane) -> int:
    return records.deal(1, jane, "Big deal")


CALL = {"kind": "call", "description": " Talked about price ", "happened_at": "2026-06-16T14:05:00"}


def test_log_on_a_contact(client, jane):
    logged = client.post("/api/activities", json={**CALL, "contact_id": jane})
    assert logged.status_code == 201
    assert logged.json() == {
        "id": 1,
        "kind": "call",
        "description": "Talked about price",
        "happened_at": "2026-06-16T14:05:00",
        "follow_up_date": None,
        "follow_up_done": False,
        "from_stage": None,
        "to_stage": None,
        "record": {
            "type": "contact",
            "id": jane,
            "name": "Jane Smith",
            "organization_name": "Acme Ltd",
        },
    }


def test_log_on_a_deal(client, deal):
    body = {**CALL, "deal_id": deal, "follow_up_date": "2026-06-20"}
    logged = client.post("/api/activities", json=body).json()
    assert logged["record"]["name"] == "Big deal"
    assert logged["follow_up_date"] == "2026-06-20"


@pytest.mark.parametrize(
    "change",
    [
        {"description": ""},
        {"description": "  "},
        {"description": None},
        {"kind": "stage_change"},
        {"kind": "visit"},
        {"happened_at": "yesterday"},
        {"contact_id": 999},
        {"contact_id": None},
        {"deal_id": 1},
    ],
)
def test_fields_are_checked(client, jane, deal, change):
    response = client.post("/api/activities", json={**CALL, "contact_id": jane, **change})
    assert response.status_code == 422


def test_edit(client, jane):
    url = f"/api/activities/{client.post('/api/activities', json={**CALL, 'contact_id': jane}).json()['id']}"
    body = {
        "kind": "email",
        "description": "Sent it",
        "happened_at": "2026-06-15T09:00:00",
        "follow_up_date": "2026-07-01",
    }
    edited = client.put(url, json=body)
    assert edited.status_code == 200
    assert {key: edited.json()[key] for key in body} == body
    assert edited.json()["record"]["id"] == jane
    assert client.put(url, json={**body, "description": ""}).status_code == 422


def test_a_follow_up_can_be_done_and_not_done(client, records, jane):
    activity = records.activity(contact_id=jane, follow_up_date=date(2026, 6, 20))
    url = f"/api/activities/{activity}/follow-up"
    assert client.patch(url, json={"done": True}).json()["follow_up_done"] is True
    assert client.patch(url, json={"done": False}).json()["follow_up_done"] is False


def test_changing_or_removing_the_follow_up_date_clears_done(client, records, jane):
    activity = records.activity(
        contact_id=jane, follow_up_date=date(2026, 6, 20), follow_up_done=True
    )
    url = f"/api/activities/{activity}"
    same_date = {**CALL, "follow_up_date": "2026-06-20"}
    assert client.put(url, json=same_date).json()["follow_up_done"] is True

    new_date = {**CALL, "follow_up_date": "2026-06-21"}
    assert client.put(url, json=new_date).json()["follow_up_done"] is False
    due = client.get("/api/dashboard").json()["follow_ups"]["due"]
    assert [item["id"] for item in due] == [activity]

    client.patch(f"{url}/follow-up", json={"done": True})
    assert client.put(url, json=CALL).json()["follow_up_done"] is False


def test_an_activity_with_no_follow_up_cannot_be_marked_done(client, records, jane):
    activity = records.activity(contact_id=jane)
    response = client.patch(f"/api/activities/{activity}/follow-up", json={"done": True})
    assert response.status_code == 409


def test_delete(client, records, jane):
    activity = records.activity(contact_id=jane)
    assert client.delete(f"/api/activities/{activity}").status_code == 204
    assert client.delete(f"/api/activities/{activity}").status_code == 404


def test_stage_changes_cannot_be_edited_finished_or_deleted(client, records, deal):
    client.post(f"/api/deals/{deal}/move", json={"stage": "won"})
    [entry] = client.get(f"/api/deals/{deal}/timeline").json()
    url = f"/api/activities/{entry['id']}"
    for response in (
        client.put(url, json=CALL),
        client.patch(f"{url}/follow-up", json={"done": True}),
        client.delete(url),
    ):
        assert response.status_code == 409
    assert records.stage_changes(deal) == [("new", "won")]
