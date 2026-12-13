"""test_leaderboard.py — Leaderboard, session, and vocab endpoint tests."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_leaderboard_empty(client: AsyncClient):
    resp = await client.get("/leaderboard")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_leaderboard_has_rank_field(client: AsyncClient):
    # Create a user with some XP
    await client.post("/auth/signup", json={"username": "lbplayer", "password": "pass1234"})
    resp = await client.get("/leaderboard")
    assert resp.status_code == 200
    data = resp.json()
    if data:
        assert "rank" in data[0]
        assert "username" in data[0]
        assert "xp" in data[0]
        assert "level" in data[0]


@pytest.mark.asyncio
async def test_create_game_session(client: AsyncClient, auth_headers: dict):
    resp = await client.post("/games/sessions", json={
        "mode": "synonym",
        "is_multiplayer": False,
        "participants": ["testplayer"]
    }, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["mode"] == "synonym"
    assert "id" in data


@pytest.mark.asyncio
async def test_update_game_session(client: AsyncClient, auth_headers: dict):
    create = await client.post("/games/sessions", json={
        "mode": "race", "is_multiplayer": False, "participants": []
    }, headers=auth_headers)
    session_id = create.json()["id"]

    resp = await client.put(f"/games/sessions/{session_id}", json={
        "scores": {"testplayer": 350},
        "xp_awarded": 350,
        "completed": True,
        "duration_seconds": 60
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["completed"] is True
    assert data["xp_awarded"] == 350


@pytest.mark.asyncio
async def test_update_nonexistent_session(client: AsyncClient):
    resp = await client.put("/games/sessions/99999", json={"completed": True})
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_update_user_stats(client: AsyncClient):
    signup = await client.post("/auth/signup", json={
        "username": "statsuser", "password": "statspass"
    })
    user_id = signup.json()["user"]["id"]
    resp = await client.put(f"/users/{user_id}/stats", json={
        "xp": 2500, "coins": 800, "wins": 5, "streak": 3
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["xp"] == 2500
    assert data["level"] == 3  # 2500 // 1000 + 1


@pytest.mark.asyncio
async def test_get_vocab_empty(client: AsyncClient):
    signup = await client.post("/auth/signup", json={"username": "vocabuser", "password": "pass1234"})
    user_id = signup.json()["user"]["id"]
    resp = await client.get(f"/vocab/{user_id}")
    assert resp.status_code == 200
    assert resp.json() == []


@pytest.mark.asyncio
async def test_add_vocab_word(client: AsyncClient):
    signup = await client.post("/auth/signup", json={"username": "vocabadder", "password": "pass1234"})
    user_id = signup.json()["user"]["id"]
    resp = await client.post(f"/vocab/{user_id}", json={
        "word": "EPHEMERAL", "definition": "Lasting for a very short time"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["word"] == "EPHEMERAL"
    assert data["mastery_pct"] == 40


@pytest.mark.asyncio
async def test_add_vocab_upsert(client: AsyncClient):
    signup = await client.post("/auth/signup", json={"username": "vocabdup", "password": "pass1234"})
    user_id = signup.json()["user"]["id"]
    await client.post(f"/vocab/{user_id}", json={"word": "RESILIENT", "definition": "Bouncing back"})
    resp = await client.post(f"/vocab/{user_id}", json={"word": "RESILIENT", "definition": "Bouncing back"})
    assert resp.status_code == 201
    assert resp.json()["times_seen"] == 2
    assert resp.json()["mastery_pct"] == 45


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    resp = await client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "model" in data


@pytest.mark.asyncio
async def test_root_endpoint(client: AsyncClient):
    resp = await client.get("/")
    assert resp.status_code == 200
    assert "LexiQuest" in resp.json()["message"]


@pytest.mark.asyncio
async def test_get_nonexistent_user(client: AsyncClient):
    resp = await client.get("/users/99999")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_leaderboard_limit(client: AsyncClient):
    resp = await client.get("/leaderboard?limit=5")
    assert resp.status_code == 200
    assert len(resp.json()) <= 5
