# LexiQuest AI — FastAPI Backend

AI-powered vocabulary RPG backend built with **FastAPI**, **SQLite**, and **Hugging Face T5-small**.

---

## Architecture

```
lexiquest-fastapi/
├── main.py           FastAPI app — all routes
├── models.py         SQLAlchemy ORM (User, GameSession, VocabEntry)
├── database.py       Async SQLite engine + session factory
├── ai.py             T5-small integration + rule-based fallback
├── static/
│   └── api.js        Drop-in frontend client (replaces Anthropic calls)
├── tests/
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_games.py
│   ├── test_leaderboard.py
│   └── test_ai_engine.py
├── .env.example
├── requirements.txt
└── README.md
```

---

## Quick Start

### 1. Requirements

- Python ≥ 3.10
- pip ≥ 23

### 2. Install

```bash
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configure

```bash
cp .env.example .env
# Edit .env — no required secrets for local dev (defaults work out of the box)
```

### 4. Run

```bash
python main.py
# or
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Visit:
- **API docs:** http://localhost:8000/docs
- **Health check:** http://localhost:8000/health

---

## API Endpoints

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Register new user |
| POST | `/auth/login` | Login, get JWT token |
| POST | `/auth/guest` | Create guest session |
| GET | `/auth/me` | Get current user (requires token) |

### Games

| Method | Path | Description |
|--------|------|-------------|
| GET | `/games/play/{mode}` | Get AI challenge for mode |
| POST | `/games/play/{mode}` | Validate player answer |
| POST | `/games/grammar` | Grammar correction via T5 |

**Supported modes:** `guess`, `fillblank`, `synonym`, `antonym`, `name5`, `race`, `context`, `morph`

### Sessions & Stats

| Method | Path | Description |
|--------|------|-------------|
| POST | `/games/sessions` | Create game session |
| PUT | `/games/sessions/{id}` | Update session scores |
| PUT | `/users/{id}/stats` | Update XP, coins, wins, etc. |
| GET | `/users/{id}` | Get user profile |

### Leaderboard & Vocab

| Method | Path | Description |
|--------|------|-------------|
| GET | `/leaderboard?limit=20` | Top players by XP |
| GET | `/vocab/{user_id}` | User vocabulary vault |
| POST | `/vocab/{user_id}` | Add word to vault |

---

## Frontend Integration

Drop `static/api.js` into your HTML pages before any game scripts:

```html
<!-- In index.html / auth.html / dashboard.html -->
<script>
  // Optional: override default API base
  window.LEXIQUEST_API_BASE = 'http://localhost:8000';
</script>
<script src="api.js"></script>
```

**Before (old Anthropic proxy call):**
```js
const res = await fetch('/api/ai', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt: 'Is "joyful" a synonym of "happy"? ...' })
});
const data = await res.json();
```

**After (FastAPI endpoint):**
```js
const data = await LQ.GameAPI.validateSynonym('happy', 'joyful');
// { valid: true, rarity: 'common', reason: '"joyful" is a valid synonym of "happy".' }
```

### Auth in auth.html

```js
// Signup
const user = await LQ.AuthAPI.signup({
  username: 'LexiHero', password: 'secure123',
  email: 'player@example.com', avatar: '🦉'
});

// Login
const user = await LQ.AuthAPI.login({ username: 'LexiHero', password: 'secure123' });

// Guest
const user = await LQ.AuthAPI.guest();
```

### Game calls in dashboard.html

```js
// Get a Synonym Duel word
const { word } = await LQ.GameAPI.synonymChallenge();

// Validate answer
const result = await LQ.GameAPI.validateSynonym(word, userInput);
if (result.valid) {
  LQ.Store.addXP(result.rarity === 'rare' ? 60 : 20);
  await LQ.VocabAPI.add(user.id, userInput, `Synonym of ${word}`);
}

// Leaderboard
const leaders = await LQ.LeaderboardAPI.get(10);
```

---

## T5-small Model

The backend loads `t5-small` (60M params) from Hugging Face once at startup:

```
Model cache: ./model_cache/
Inference: CPU (auto; GPU used if available via torch)
Latency: ~200–500ms per inference (cached after first call)
Cache: LRU 512 entries (configurable via MAX_CACHE_SIZE in .env)
```

**If T5 fails to load** (no internet, memory constraints), all endpoints fall back gracefully to a built-in rule-based vocabulary engine — games remain fully playable.

---

## Running Tests

```bash
# All tests
pytest

# With coverage
pytest --cov=. --cov-report=term-missing

# Specific file
pytest tests/test_auth.py -v
pytest tests/test_ai_engine.py -v   # No T5 required
```

Tests use an in-memory SQLite database and mock the lifespan (no T5 load during tests).

---

## Deploy to Hugging Face Spaces

1. Create a new Space → **Gradio** or **Docker** SDK
2. Add a `Dockerfile`:

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 7860
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
```

3. Set Space secrets (Settings → Repository secrets):
   - `SECRET_KEY` → random 32+ char string
   - `DATABASE_URL` → `sqlite+aiosqlite:///./lexiquest.db`

4. Push code. The Space auto-builds and runs.

5. Update your frontend:
```js
window.LEXIQUEST_API_BASE = 'https://YOUR-USERNAME-lexiquest-ai.hf.space';
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./lexiquest.db` | Async SQLite URL |
| `SECRET_KEY` | *(dev default)* | JWT signing key — **change in production** |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Token TTL (24h) |
| `MODEL_NAME` | `t5-small` | HF model name |
| `MODEL_CACHE_DIR` | `./model_cache` | Local model cache path |
| `LOG_LEVEL` | `INFO` | Loguru log level |
| `CORS_ORIGINS` | `http://localhost:3000,...` | Allowed CORS origins |
| `MAX_CACHE_SIZE` | `512` | T5 inference LRU cache size |

---

## Security Notes

- JWT tokens expire after 24h by default
- Passwords hashed with bcrypt (passlib)
- API key never stored in code — loaded from `.env`
- Input validated via Pydantic v2 models
- CORS restricted to configured origins
- SQL injection prevented by SQLAlchemy ORM
