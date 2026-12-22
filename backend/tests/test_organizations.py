import pytest


def names(response) -> list[str]:
    return [item["name"] for item in response.json()["items"]]


def test_add_read_and_update(client):
    added = client.post(
        "/api/organizations",
        json={"name": "  Acme Ltd ", "website": "acme.example", "industry": "Retail", "notes": ""},
    )
    assert added.status_code == 201
    organization = added.json()
    assert organization["name"] == "Acme Ltd"
    assert organization["notes"] is None
    url = f"/api/organizations/{organization['id']}"
    assert client.get(url).json() == organization

    updated = client.put(url, json={"name": "Acme Group", "industry": "Finance"})
    assert updated.status_code == 200
    assert client.get(url).json()["name"] == "Acme Group"
    assert client.get(url).json()["website"] is None


@pytest.mark.parametrize("details", [{}, {"name": ""}, {"name": "   "}, {"name": None}])
def test_a_name_is_required(client, details):
    response = client.post("/api/organizations", json=details)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "name"]


def test_one_that_does_not_exist(client):
    for response in (
        client.get("/api/organizations/999"),
        client.put("/api/organizations/999", json={"name": "Ghost"}),
        client.delete("/api/organizations/999"),
        client.get("/api/organizations/999/delete-check"),
    ):
        assert response.status_code == 404
        assert "doesn't exist" in response.json()["detail"]


def test_search_looks_in_each_field_and_ignores_case(client, records):
    records.organization("Northgate Haulage", website="ngh.example", industry="Logistics")
    records.organization("Silverbirch Capital", website="silver.example", industry="Finance")

    def search(text):
        return names(client.get("/api/organizations", params={"q": text}))

    assert search("GATE h") == ["Northgate Haulage"]
    assert search("SILVER.ex") == ["Silverbirch Capital"]
    assert search("logis") == ["Northgate Haulage"]
    assert search("  finance ") == ["Silverbirch Capital"]
    assert search("nothing like it") == []
    assert len(search("")) == 2


def test_search_treats_wildcards_as_ordinary_text(client, records):
    records.organization("100% Cotton")
    records.organization("Snake_case Ltd")
    records.organization("Plain")
    assert names(client.get("/api/organizations", params={"q": "%"})) == ["100% Cotton"]
    assert names(client.get("/api/organizations", params={"q": "_"})) == ["Snake_case Ltd"]


def test_sorting_ignores_capitals_and_puts_blanks_last_both_ways(client, records):
    records.organization("beta", industry="Retail")
    records.organization("Alpha", industry=None)
    records.organization("Gamma", industry="finance")

    def ordered(sort, direction):
        return names(client.get("/api/organizations", params={"sort": sort, "dir": direction}))

    assert names(client.get("/api/organizations")) == ["Alpha", "beta", "Gamma"]
    assert ordered("name", "desc") == ["Gamma", "beta", "Alpha"]
    assert ordered("industry", "asc") == ["Gamma", "beta", "Alpha"]
    assert ordered("industry", "desc") == ["beta", "Gamma", "Alpha"]
    assert client.get("/api/organizations", params={"sort": "notes"}).status_code == 422


def test_pages_of_25_never_repeat_or_skip_a_row(client, records):
    ids = {records.organization(f"Org {n}", industry="Same for all") for n in range(60)}

    for direction in ("asc", "desc"):
        seen = []
        for page, size in ((1, 25), (2, 25), (3, 10)):
            body = client.get(
                "/api/organizations", params={"sort": "industry", "dir": direction, "page": page}
            ).json()
            assert (body["total"], body["page"], body["page_size"]) == (60, page, 25)
            assert len(body["items"]) == size
            seen += [item["id"] for item in body["items"]]
        assert len(seen) == 60
        assert set(seen) == ids


def test_a_page_past_the_end_gives_the_last_page(client, records):
    for n in range(30):
        records.organization(f"Org {n:02}")
    body = client.get("/api/organizations", params={"page": 9}).json()
    assert body["page"] == 2
    assert len(body["items"]) == 5

    nothing = client.get("/api/organizations", params={"page": 9, "q": "zzz"}).json()
    assert (nothing["page"], nothing["total"], nothing["items"]) == (1, 0, [])


def test_an_organization_comes_with_its_contacts_and_deals(client, records):
    acme, other = records.organization(), records.organization("Other")
    jane = records.contact(acme, job_title="Buyer", status="customer")
    records.contact(other, "Someone else")
    deal = records.deal(acme, jane, value=500)

    body = client.get(f"/api/organizations/{acme}").json()
    assert body["contacts"] == [
        {"id": jane, "name": "Jane Smith", "job_title": "Buyer", "status": "customer"}
    ]
    assert body["deals"] == [
        {
            "id": deal,
            "name": "Big deal",
            "stage": "new",
            "value": 500,
            "close_date": "2026-06-17",
            "is_late": False,
        }
    ]


def test_delete(client, records):
    acme = records.organization()
    assert client.get(f"/api/organizations/{acme}/delete-check").json()["blocking"] == []
    assert client.delete(f"/api/organizations/{acme}").status_code == 204
    assert client.get(f"/api/organizations/{acme}").status_code == 404


def test_delete_is_blocked_by_contacts_and_deals(client, records):
    acme = records.organization()
    jane = records.contact(acme)
    deal = records.deal(acme, jane)
    blocking = [
        {"type": "contact", "id": jane, "name": "Jane Smith"},
        {"type": "deal", "id": deal, "name": "Big deal"},
    ]

    assert client.get(f"/api/organizations/{acme}/delete-check").json()["blocking"] == blocking
    response = client.delete(f"/api/organizations/{acme}")
    assert response.status_code == 409
    assert response.json()["blocking"] == blocking
    assert "Acme Ltd can't be deleted" in response.json()["detail"]
    assert client.get(f"/api/organizations/{acme}").status_code == 200


def test_options_for_pickers(client, records):
    for n in range(30):
        records.organization(f"Org {n:02}")
    match = records.organization("acme", website="org.example")

    options = client.get("/api/organizations/options", params={"q": "ORG"}).json()
    assert [option["name"] for option in options] == [f"Org {n:02}" for n in range(20)]
    assert client.get("/api/organizations/options", params={"q": "acm"}).json() == [
        {"id": match, "name": "acme"}
    ]
