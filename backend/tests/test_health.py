import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


def test_health_says_which_database_is_in_use(monkeypatch):
    client = TestClient(app, base_url="http://127.0.0.1")

    monkeypatch.setenv("ACCOUNTABLE_DB", "data/anything.test.db")
    assert client.get("/api/health").json() == {"status": "ok", "database": "test"}

    monkeypatch.delenv("ACCOUNTABLE_DB")
    assert client.get("/api/health").json() == {"status": "ok", "database": "real"}


@pytest.mark.parametrize("host", ["localhost:5173", "127.0.0.1:8000"])
def test_this_computers_own_addresses_are_answered(client, host):
    assert client.get("/api/contacts", headers={"host": host}).status_code == 200


@pytest.mark.parametrize("host", ["evil.example", "localhost.evil.example:8000"])
def test_any_other_host_name_is_refused(client, host):
    assert client.get("/api/contacts", headers={"host": host}).status_code == 400
