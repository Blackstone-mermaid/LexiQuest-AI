"""test_games.py — Game endpoint tests (GET challenge + POST validate)."""
import pytest
from httpx import AsyncClient


# ── GET /games/play/{mode} ────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_guess_challenge(client: AsyncClient):
    resp = await client.get("/games/play/guess")
    assert resp.status_code == 200
    data = resp.json()
    assert "word" in data
    assert "clue" in data
    assert "hints" in data
    assert isinstance(data["hints"], list)
    assert len(data["word"]) > 3


@pytest.mark.asyncio
async def test_get_fillblank_challenge(client: AsyncClient):
    resp = await client.get("/games/play/fillblank")
    assert resp.status_code == 200
    data = resp.json()
    assert "sentence" in data
    assert "______" in data["sentence"]
    assert "accepted" in data
    assert isinstance(data["accepted"], list)
    assert len(data["accepted"]) > 0


@pytest.mark.asyncio
async def test_get_synonym_challenge(client: AsyncClient):
    resp = await client.get("/games/play/synonym")
    assert resp.status_code == 200
    assert "word" in resp.json()


@pytest.mark.asyncio
async def test_get_antonym_challenge(client: AsyncClient):
    resp = await client.get("/games/play/antonym")
    assert resp.status_code == 200
    assert "word" in resp.json()


@pytest.mark.asyncio
async def test_get_name5_challenge(client: AsyncClient):
    resp = await client.get("/games/play/name5")
    assert resp.status_code == 200
    assert "theme" in resp.json()


@pytest.mark.asyncio
async def test_get_race_challenge(client: AsyncClient):
    resp = await client.get("/games/play/race")
    assert resp.status_code == 200
    assert "prompt" in resp.json()


@pytest.mark.asyncio
async def test_get_context_challenge(client: AsyncClient):
    resp = await client.get("/games/play/context")
    assert resp.status_code == 200
    data = resp.json()
    assert "sentence" in data
    assert "options" in data
    assert len(data["options"]) == 4
    assert "correct_index" in data


@pytest.mark.asyncio
async def test_get_morph_challenge(client: AsyncClient):
    resp = await client.get("/games/play/morph")
    assert resp.status_code == 200
    assert "base" in resp.json()


@pytest.mark.asyncio
async def test_unknown_mode(client: AsyncClient):
    resp = await client.get("/games/play/unknownmode")
    assert resp.status_code == 404


# ── POST /games/play/{mode} ───────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_validate_synonym_valid(client: AsyncClient):
    resp = await client.post("/games/play/synonym", json={"word": "happy", "answer": "joyful"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is True
    assert "rarity" in data


@pytest.mark.asyncio
async def test_validate_synonym_invalid(client: AsyncClient):
    resp = await client.post("/games/play/synonym", json={"word": "happy", "answer": "elephant"})
    assert resp.status_code == 200
    assert resp.json()["valid"] is False


@pytest.mark.asyncio
async def test_validate_antonym_valid(client: AsyncClient):
    resp = await client.post("/games/play/antonym", json={"word": "expand", "answer": "shrink"})
    assert resp.status_code == 200
    assert resp.json()["valid"] is True


@pytest.mark.asyncio
async def test_validate_antonym_invalid(client: AsyncClient):
    resp = await client.post("/games/play/antonym", json={"word": "expand", "answer": "grow"})
    assert resp.status_code == 200
    assert resp.json()["valid"] is False


@pytest.mark.asyncio
async def test_validate_fillblank(client: AsyncClient):
    resp = await client.post("/games/play/fillblank", json={
        "answer": "resilient",
        "sentence": "Despite many setbacks, she remained ______ and never gave up.",
        "accepted": ["resilient", "determined", "persistent"]
    })
    assert resp.status_code == 200
    assert resp.json()["valid"] is True


@pytest.mark.asyncio
async def test_validate_fillblank_wrong(client: AsyncClient):
    resp = await client.post("/games/play/fillblank", json={
        "answer": "purple",
        "sentence": "Despite many setbacks, she remained ______ and never gave up.",
        "accepted": ["resilient", "determined"]
    })
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_validate_name5_valid(client: AsyncClient):
    resp = await client.post("/games/play/name5", json={"answer": "wave", "theme": "OCEAN"})
    assert resp.status_code == 200
    assert "valid" in resp.json()


@pytest.mark.asyncio
async def test_validate_race(client: AsyncClient):
    resp = await client.post("/games/play/race", json={"answer": "wave", "theme": "OCEAN"})
    assert resp.status_code == 200
    assert "valid" in resp.json()


@pytest.mark.asyncio
async def test_validate_morph_valid(client: AsyncClient):
    resp = await client.post("/games/play/morph", json={"answer": "actor", "base_word": "ACT"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is True
    assert "form_type" in data


@pytest.mark.asyncio
async def test_validate_morph_invalid(client: AsyncClient):
    resp = await client.post("/games/play/morph", json={"answer": "banana", "base_word": "ACT"})
    assert resp.status_code == 200
    assert resp.json()["valid"] is False


@pytest.mark.asyncio
async def test_validate_guess_correct(client: AsyncClient):
    resp = await client.post("/games/play/guess", json={"word": "RESILIENT", "answer": "RESILIENT"})
    assert resp.status_code == 200
    assert resp.json()["correct"] is True


@pytest.mark.asyncio
async def test_synonym_missing_word(client: AsyncClient):
    resp = await client.post("/games/play/synonym", json={"answer": "joyful"})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_grammar_check(client: AsyncClient):
    resp = await client.post("/games/grammar", json={"text": "She don't like apples."})
    assert resp.status_code == 200
    assert "original" in resp.json()
    assert "corrected" in resp.json()
