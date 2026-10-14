"""End-to-end flow against the real database. Skipped when Postgres is not reachable."""
import pytest
from fastapi.testclient import TestClient

import psycopg

from filmer_api.config import settings

try:
    psycopg.connect(settings.database_url, connect_timeout=2).close()
except Exception:  # pragma: no cover
    pytest.skip("database not reachable", allow_module_level=True)

from filmer_api.main import app

DRIVE = 64690


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_search_finds_drive(client):
    hits = client.get("/search", params={"q": "drive"}).json()
    assert any(h["tmdb_id"] == DRIVE for h in hits)


def test_full_session(client):
    r = client.post("/sessions", json={"seed_tmdb_id": DRIVE, "target": 15, "region": "GB"})
    assert r.status_code == 201, r.text
    body = r.json()
    sid = body["session"]["id"]
    assert body["session"]["seed"]["title"] == "Drive"
    assert len(body["cards"]) == settings.queue_size
    assert all(c["providers"] for c in body["cards"]), "every card must be watchable in region"

    # Swipe until the target is reached: right on every other card.
    swipes = 0
    while body["session"]["status"] == "swiping":
        card = body["cards"][0]
        verdict = "right" if swipes % 2 == 0 else "left"
        body = client.post(f"/sessions/{sid}/verdicts", json={"tmdb_id": card["tmdb_id"], "verdict": verdict}).json()
        swipes += 1
        assert swipes < 200
    assert body["session"]["status"] == "showdown"
    assert body["session"]["shortlist_count"] == 15
    assert body["cards"] == []

    shortlist = body["session"]["shortlist"]
    duels = [{"winner": shortlist[0], "loser": x} for x in shortlist[1:]]
    body = client.post(f"/sessions/{sid}/showdown", json={"duels": duels, "pick": shortlist[0]}).json()
    assert body["session"]["status"] == "done" and body["session"]["pick"] == shortlist[0]

    assert client.post(f"/sessions/{sid}/feedback", json={"stars": 4, "text": "good vibes"}).json() == {"ok": True}


def test_verdict_on_unshown_film_is_rejected(client):
    sid = client.post("/sessions", json={"seed_tmdb_id": DRIVE, "target": 15, "region": "US"}).json()["session"]["id"]
    assert client.post(f"/sessions/{sid}/verdicts", json={"tmdb_id": 1, "verdict": "left"}).status_code == 400


def test_early_finish_with_one_film_is_the_pick(client):
    body = client.post("/sessions", json={"seed_tmdb_id": DRIVE, "target": 30, "region": "US"}).json()
    sid = body["session"]["id"]
    assert client.post(f"/sessions/{sid}/finish").status_code == 409  # empty shortlist
    first = body["cards"][0]["tmdb_id"]
    client.post(f"/sessions/{sid}/verdicts", json={"tmdb_id": first, "verdict": "right"})
    body = client.post(f"/sessions/{sid}/finish").json()
    assert body["session"]["status"] == "done" and body["session"]["pick"] == first
