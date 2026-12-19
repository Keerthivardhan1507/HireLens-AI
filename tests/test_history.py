import os
import pytest
from fastapi.testclient import TestClient
from main import app


def test_optional_history(monkeypatch):
    monkeypatch.delenv("MYSQL_HOST", raising=False)
    assert TestClient(app).get("/history").json() == {"enabled": False, "items": []}


@pytest.mark.skipif(os.getenv("RUN_MYSQL_TESTS") != "1", reason="Requires a configured test database")
def test_browser_scoping():
    first = TestClient(app, base_url="https://testserver")
    other = TestClient(app, base_url="https://testserver")
    data = dict(title="Developer", jd="Fictional role", posting="Example", channels=[],
                criteria=["Python"], weights=[10], results=[], sample=True)
    uid = first.post("/history", json=data).json()["id"]
    path = "/history/" + uid
    try:
        assert first.get(path).json() == data
        assert other.get("/history").json()["items"] == []
        assert other.get(path).status_code == 404
        assert other.delete(path).status_code == 404
    finally:
        assert first.delete(path).status_code == 200
    assert first.get(path).status_code == 404
