"""test_auth.py — Auth endpoint tests."""
import pytest
import pytest_asyncio
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_signup_success(client: AsyncClient):
    resp = await client.post("/auth/signup", json={
        "username": "newplayer", "password": "secure123", "avatar": "🦊"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "access_token" in data
    assert data["user"]["username"] == "newplayer"
    assert data["user"]["xp"] == 0
    assert data["user"]["coins"] == 500
    assert data["user"]["level"] == 1
    assert "hashed_password" not in data["user"]


@pytest.mark.asyncio
async def test_signup_duplicate(client: AsyncClient):
    await client.post("/auth/signup", json={"username": "dup_user", "password": "pass123"})
    resp = await client.post("/auth/signup", json={"username": "dup_user", "password": "pass456"})
    assert resp.status_code == 409
    assert "taken" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_login_success(client: AsyncClient):
    await client.post("/auth/signup", json={"username": "logintest", "password": "mypassword"})
    resp = await client.post("/auth/login", json={"username": "logintest", "password": "mypassword"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    await client.post("/auth/signup", json={"username": "wrongpass", "password": "correct"})
    resp = await client.post("/auth/login", json={"username": "wrongpass", "password": "wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_login_nonexistent_user(client: AsyncClient):
    resp = await client.post("/auth/login", json={"username": "nobody", "password": "any"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_me(client: AsyncClient, auth_headers: dict):
    resp = await client.get("/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["username"] == "testplayer"


@pytest.mark.asyncio
async def test_get_me_unauthenticated(client: AsyncClient):
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_guest_login(client: AsyncClient):
    resp = await client.post("/auth/guest")
    assert resp.status_code == 200
    data = resp.json()
    assert data["user"]["is_guest"] is True
    assert data["user"]["username"].startswith("Guest_")


@pytest.mark.asyncio
async def test_username_too_short(client: AsyncClient):
    resp = await client.post("/auth/signup", json={"username": "a", "password": "password123"})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_password_too_short(client: AsyncClient):
    resp = await client.post("/auth/signup", json={"username": "validname", "password": "ab"})
    assert resp.status_code == 422
