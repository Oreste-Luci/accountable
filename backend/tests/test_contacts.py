import pytest


@pytest.fixture
def acme(records) -> int:
    return records.organization("Acme Ltd")


def names(response) -> list[str]:
    return [item["name"] for item in response.json()["items"]]


def test_a_new_contact_is_a_lead_unless_chosen_otherwise(client, acme):
    added = client.post("/api/contacts", json={"name": "Jane Smith", "organization_id": acme})
    assert added.status_code == 201
    assert added.json() == {
        "id": 1,
        "name": "Jane Smith",
        "job_title": None,
        "status": "lead",
        "email": None,
        "phone": None,
        "organization_id": acme,
        "organization_name": "Acme Ltd",
        "deals": [],
    }
    customer = client.post(
        "/api/contacts", json={"name": "Bo", "organization_id": acme, "status": "customer"}
    )
    assert customer.json()["status"] == "customer"


def test_update(client, records, acme):
    jane = records.contact(acme)
    details = {
        "name": "Jane Jones",
        "organization_id": acme,
        "email": " jane@acme.example ",
        "phone": "+1 555 0100",
        "job_title": "Buyer",
        "status": "qualified",
    }
    assert client.put(f"/api/contacts/{jane}", json=details).status_code == 200
    saved = client.get(f"/api/contacts/{jane}").json()
    assert {key: saved[key] for key in details} == {**details, "email": "jane@acme.example"}


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": ""}, "name"),
        ({"organization_id": None}, "organization_id"),
        ({"organization_id": 999}, "organization_id"),
        ({"email": "jane"}, "email"),
        ({"email": "jane@acme"}, "email"),
        ({"email": "jane smith@acme.example"}, "email"),
        ({"status": "friend"}, "status"),
    ],
)
def test_fields_are_checked(client, acme, change, field):
    details = {"name": "Jane", "organization_id": acme, **change}
    response = client.post("/api/contacts", json=details)
    assert response.status_code == 422
    assert field in response.json()["detail"][0]["loc"]


@pytest.mark.parametrize("email", ["", None, "jane@acme.example", "j.s+x@mail.acme.example"])
def test_email_is_optional(client, acme, email):
    response = client.post(
        "/api/contacts", json={"name": "Jane", "organization_id": acme, "email": email}
    )
    assert response.json()["email"] == (email or None)


def test_search_looks_in_each_field(client, records, acme):
    other = records.organization("Harbour Books")
    records.contact(
        acme, "Priya Raman", email="pr@acme.example", phone="+1 555 0101", job_title="IT Manager"
    )
    records.contact(other, "Tom Askew", email="tom@hb.example", phone="+44 20 7", job_title="Owner")

    def search(text):
        return names(client.get("/api/contacts", params={"q": text}))

    assert search("priya") == ["Priya Raman"]
    assert search("PR@acme") == ["Priya Raman"]
    assert search("555 01") == ["Priya Raman"]
    assert search("it man") == ["Priya Raman"]
    assert search("harbour") == ["Tom Askew"]


def test_the_status_filter_works_together_with_search(client, records, acme):
    records.contact(acme, "Ann Lead", status="lead")
    records.contact(acme, "Ann Customer", status="customer")
    records.contact(acme, "Bob Customer", status="customer")

    def search(**params):
        return names(client.get("/api/contacts", params=params))

    assert search(status="customer") == ["Ann Customer", "Bob Customer"]
    assert search(status="customer", q="ann") == ["Ann Customer"]
    assert search(status="qualified") == []
    assert len(search()) == 3


def test_sorting_by_organization_and_pages(client, records, acme):
    zed = records.organization("zed")
    records.contact(zed, "Ann")
    for n in range(26):
        records.contact(acme, f"Person {n:02}")

    first = client.get("/api/contacts", params={"sort": "organization", "dir": "desc"}).json()
    assert first["items"][0]["name"] == "Ann"
    assert (len(first["items"]), first["total"]) == (25, 27)
    second = client.get(
        "/api/contacts", params={"sort": "organization", "dir": "desc", "page": 2}
    ).json()
    assert len({item["id"] for item in first["items"] + second["items"]}) == 27


def test_a_main_contact_cannot_change_organization(client, records, acme):
    other = records.organization("Other")
    jane = records.contact(acme)
    deal = records.deal(acme, jane)

    response = client.put(
        f"/api/contacts/{jane}", json={"name": "Jane Smith", "organization_id": other}
    )
    assert response.status_code == 409
    assert response.json()["blocking"] == [{"type": "deal", "id": deal, "name": "Big deal"}]
    assert client.get(f"/api/contacts/{jane}").json()["organization_id"] == acme

    # Anything else about them can still change.
    renamed = client.put(f"/api/contacts/{jane}", json={"name": "Jane J", "organization_id": acme})
    assert renamed.status_code == 200


def test_a_contact_with_no_deals_can_change_organization(client, records, acme):
    other = records.organization("Other")
    jane = records.contact(acme)
    response = client.put(f"/api/contacts/{jane}", json={"name": "Jane", "organization_id": other})
    assert response.json()["organization_name"] == "Other"


def test_delete_is_blocked_by_deals(client, records, acme):
    jane = records.contact(acme)
    deal = records.deal(acme, jane)
    blocking = [{"type": "deal", "id": deal, "name": "Big deal"}]

    assert client.get(f"/api/contacts/{jane}/delete-check").json()["blocking"] == blocking
    response = client.delete(f"/api/contacts/{jane}")
    assert response.status_code == 409
    assert response.json()["blocking"] == blocking
    assert client.get(f"/api/contacts/{jane}").status_code == 200


def test_deleting_removes_their_activities_only(client, records, acme):
    jane, bo = records.contact(acme), records.contact(acme, "Bo")
    records.activity(contact_id=jane)
    records.activity(contact_id=jane)
    records.activity(contact_id=bo)

    check = client.get(f"/api/contacts/{jane}/delete-check").json()
    assert check == {"blocking": [], "activity_count": 2}
    assert client.delete(f"/api/contacts/{jane}").status_code == 204
    assert client.get(f"/api/contacts/{jane}").status_code == 404
    assert records.count_activities() == 1


def test_options_can_be_limited_to_one_organization(client, records, acme):
    other = records.organization("Other")
    jane = records.contact(acme, "Jane")
    records.contact(other, "Janet")

    def options(**params):
        return client.get("/api/contacts/options", params=params).json()

    assert [option["name"] for option in options(q="JAN")] == ["Jane", "Janet"]
    assert options(q="jan", organization_id=acme) == [
        {"id": jane, "name": "Jane", "organization_id": acme, "organization_name": "Acme Ltd"}
    ]


def test_one_that_does_not_exist(client, acme):
    assert client.get("/api/contacts/999").status_code == 404
    assert client.delete("/api/contacts/999").status_code == 404
    details = {"name": "Ghost", "organization_id": acme}
    assert client.put("/api/contacts/999", json=details).status_code == 404
