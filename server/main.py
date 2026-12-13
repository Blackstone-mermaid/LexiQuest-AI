"""
main.py — LexiQuest AI FastAPI application.

Endpoints:
  POST /auth/signup         → Register new user
  POST /auth/login          → Authenticate user
  GET  /auth/me             → Get current user (token)
  PUT  /users/{id}/stats    → Update XP/coins/stats

  GET  /games/play/{mode}   → Get AI challenge for a game mode
  POST /games/play/{mode}   → Validate player answer
  POST /games/sessions      → Create game session
  PUT  /games/sessions/{id} → Update session (scores, completion)

  GET  /leaderboard         → Top players by XP
  GET  /vocab/{user_id}     → User vocab vault
  POST /vocab/{user_id}     → Add word to vault

  GET  /health              → Health check
"""
import os
import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from loguru import logger
from passlib.context import CryptContext
from jose import JWTError, jwt
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, desc
from dotenv import load_dotenv

from database import init_db, get_db
from models import User, GameSession, VocabEntry
import ai as ai_engine

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "insecure-dev-key-change-in-production")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5000").split(",")

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


# ── LIFESPAN ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting LexiQuest AI backend…")
    await init_db()
    # Load T5 in background thread to avoid blocking startup
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, ai_engine.load_model)
    logger.success("Startup complete.")
    yield
    logger.info("Shutting down…")


# ── APP ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="LexiQuest AI",
    description="AI-powered vocabulary RPG backend",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── SECURITY HELPERS ─────────────────────────────────────────────────────────

def hash_password(pw: str) -> str:
    return pwd_ctx.hash(pw)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_ctx.verify(plain, hashed)

def create_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode["exp"] = expire
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if not username:
            return None
    except JWTError:
        return None
    result = await db.execute(select(User).where(User.username == username))
    return result.scalar_one_or_none()

async def require_user(user: Optional[User] = Depends(get_current_user)) -> User:
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    return user


# ── PYDANTIC SCHEMAS ──────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=64)
    password: str = Field(..., min_length=6)
    email: Optional[str] = None
    avatar: str = "🦉"

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class StatsUpdate(BaseModel):
    xp: Optional[int] = None
    coins: Optional[int] = None
    streak: Optional[int] = None
    wins: Optional[int] = None
    total_answers: Optional[int] = None
    correct_answers: Optional[int] = None
    words_learned: Optional[int] = None
    sessions_played: Optional[int] = None

class GameAnswerRequest(BaseModel):
    answer: str = ""
    word: Optional[str] = None
    sentence: Optional[str] = None
    accepted: Optional[list[str]] = None
    theme: Optional[str] = None
    base_word: Optional[str] = None
    question_index: Optional[int] = None

class SessionCreateRequest(BaseModel):
    mode: str
    is_multiplayer: bool = False
    room_code: Optional[str] = None
    participants: list[str] = []

class SessionUpdateRequest(BaseModel):
    scores: Optional[dict] = None
    xp_awarded: Optional[int] = None
    completed: Optional[bool] = None
    duration_seconds: Optional[int] = None

class VocabAddRequest(BaseModel):
    word: str
    definition: str = ""


# ── AUTH ROUTES ───────────────────────────────────────────────────────────────

@app.post("/auth/signup", response_model=TokenResponse, status_code=201, tags=["auth"])
async def signup(req: SignupRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user. Used by auth.html."""
    result = await db.execute(select(User).where(User.username == req.username))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Username already taken.")
    user = User(
        username=req.username,
        email=req.email,
        hashed_password=hash_password(req.password),
        avatar=req.avatar,
    )
    db.add(user)
    await db.flush()
    token = create_token({"sub": user.username})
    logger.info(f"New user: {user.username}")
    return TokenResponse(access_token=token, user=user.to_safe_dict())


@app.post("/auth/login", response_model=TokenResponse, tags=["auth"])
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate user. Used by auth.html."""
    result = await db.execute(select(User).where(User.username == req.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials.")
    user.last_active = datetime.now(timezone.utc)
    token = create_token({"sub": user.username})
    return TokenResponse(access_token=token, user=user.to_safe_dict())


@app.post("/auth/login/form", response_model=TokenResponse, tags=["auth"])
async def login_form(
    form: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    """OAuth2 form login (for Swagger UI 'Authorize' button)."""
    return await login(LoginRequest(username=form.username, password=form.password), db)


@app.get("/auth/me", tags=["auth"])
async def get_me(user: User = Depends(require_user)):
    return user.to_safe_dict()


@app.post("/auth/guest", response_model=TokenResponse, tags=["auth"])
async def guest_login(db: AsyncSession = Depends(get_db)):
    """Create a temporary guest user."""
    import uuid
    username = f"Guest_{uuid.uuid4().hex[:6].upper()}"
    user = User(
        username=username,
        hashed_password=hash_password(uuid.uuid4().hex),
        avatar="🦉",
        coins=100,
        is_guest=True,
    )
    db.add(user)
    await db.flush()
    token = create_token({"sub": user.username})
    return TokenResponse(access_token=token, user=user.to_safe_dict())


# ── USER ROUTES ────────────────────────────────────────────────────────────────

@app.put("/users/{user_id}/stats", tags=["users"])
async def update_stats(
    user_id: int,
    stats: StatsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """Update player stats (XP, coins, wins…). Called by dashboard after each game."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    for field, value in stats.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    user.recalculate_level()
    return user.to_safe_dict()


@app.get("/users/{user_id}", tags=["users"])
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    return user.to_safe_dict()


# ── GAME ROUTES ────────────────────────────────────────────────────────────────

@app.get("/games/play/{mode}", tags=["games"])
async def get_challenge(mode: str):
    """
    Get AI-generated challenge data for a game mode.
    Used by dashboard.html to initialize each game.
    """
    loop = asyncio.get_event_loop()

    handlers = {
        "guess":     lambda: ai_engine.get_guess_word_challenge(),
        "fillblank": lambda: ai_engine.get_fill_blank_question(),
        "synonym":   lambda: ai_engine.get_word_for_duel("synonym"),
        "antonym":   lambda: ai_engine.get_word_for_duel("antonym"),
        "name5":     lambda: ai_engine.get_theme_for_name5(),
        "race":      lambda: ai_engine.get_race_prompt(),
        "context":   lambda: ai_engine.get_context_clash_question(),
        "morph":     lambda: ai_engine.get_word_morph_base(),
    }

    if mode not in handlers:
        raise HTTPException(status_code=404, detail=f"Unknown game mode: {mode}")

    result = await loop.run_in_executor(None, handlers[mode])
    return result


@app.post("/games/play/{mode}", tags=["games"])
async def validate_answer(mode: str, req: GameAnswerRequest, db: AsyncSession = Depends(get_db)):
    """
    Validate a player's answer for a given game mode.
    Used by dashboard.html when player submits input.
    """
    loop = asyncio.get_event_loop()

    if mode == "guess":
        word = (req.word or "").upper()
        if not word:
            raise HTTPException(status_code=422, detail="'word' is required for guess mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_guess, word, req.answer)

    elif mode == "fillblank":
        accepted = req.accepted or []
        result = await loop.run_in_executor(
            None, ai_engine.validate_fill_blank, req.sentence or "", req.answer, accepted
        )

    elif mode == "synonym":
        word = req.word or ""
        if not word:
            raise HTTPException(status_code=422, detail="'word' is required for synonym mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_synonym, word, req.answer)

    elif mode == "antonym":
        word = req.word or ""
        if not word:
            raise HTTPException(status_code=422, detail="'word' is required for antonym mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_antonym, word, req.answer)

    elif mode == "name5":
        theme = req.theme or ""
        if not theme:
            raise HTTPException(status_code=422, detail="'theme' is required for name5 mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_name5_word, theme, req.answer)

    elif mode == "race":
        theme = req.theme or ""
        if not theme:
            raise HTTPException(status_code=422, detail="'theme' is required for race mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_word_association, theme, req.answer)

    elif mode == "context":
        # Context Clash is pure client-side MCQ; no server validation needed
        result = {"valid": True, "message": "Context Clash is client-validated."}

    elif mode == "morph":
        base = req.base_word or ""
        if not base:
            raise HTTPException(status_code=422, detail="'base_word' is required for morph mode.")
        result = await loop.run_in_executor(None, ai_engine.validate_word_morph, base, req.answer)

    else:
        raise HTTPException(status_code=404, detail=f"Unknown game mode: {mode}")

    return result


@app.post("/games/grammar", tags=["games"])
async def grammar_check(body: dict):
    """Grammar correction via T5."""
    text = body.get("text", "")
    if not text:
        raise HTTPException(status_code=422, detail="'text' field required.")
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, ai_engine.grammar_check, text)


# ── GAME SESSIONS ─────────────────────────────────────────────────────────────

@app.post("/games/sessions", status_code=201, tags=["sessions"])
async def create_session(
    req: SessionCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):
    """Create a new game session record."""
    session = GameSession(
        mode=req.mode,
        is_multiplayer=req.is_multiplayer,
        room_code=req.room_code,
        host_id=current_user.id if current_user else None,
    )
    session.participants = req.participants
    db.add(session)
    await db.flush()
    return session.to_dict()


@app.put("/games/sessions/{session_id}", tags=["sessions"])
async def update_session(
    session_id: int,
    req: SessionUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Update session scores and completion status."""
    result = await db.execute(select(GameSession).where(GameSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    if req.scores is not None:
        session.scores = req.scores
    if req.xp_awarded is not None:
        session.xp_awarded = req.xp_awarded
    if req.completed is not None:
        session.completed = req.completed
        if req.completed:
            session.completed_at = datetime.now(timezone.utc)
    if req.duration_seconds is not None:
        session.duration_seconds = req.duration_seconds
    return session.to_dict()


# ── LEADERBOARD ────────────────────────────────────────────────────────────────

@app.get("/leaderboard", tags=["leaderboard"])
async def leaderboard(
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
):
    """Top players by XP. Used by dashboard.html leaderboard widget."""
    result = await db.execute(
        select(User)
        .where(User.is_guest == False)
        .order_by(desc(User.xp))
        .limit(limit)
    )
    users = result.scalars().all()
    return [
        {
            "rank": i + 1,
            "username": u.username,
            "avatar": u.avatar,
            "xp": u.xp,
            "level": u.level,
            "wins": u.wins,
        }
        for i, u in enumerate(users)
    ]


# ── VOCABULARY VAULT ──────────────────────────────────────────────────────────

@app.get("/vocab/{user_id}", tags=["vocab"])
async def get_vocab(user_id: int, db: AsyncSession = Depends(get_db)):
    """Fetch a user's vocabulary vault."""
    result = await db.execute(
        select(VocabEntry)
        .where(VocabEntry.user_id == user_id)
        .order_by(desc(VocabEntry.added_at))
        .limit(50)
    )
    entries = result.scalars().all()
    return [e.to_dict() for e in entries]


@app.post("/vocab/{user_id}", status_code=201, tags=["vocab"])
async def add_vocab(user_id: int, req: VocabAddRequest, db: AsyncSession = Depends(get_db)):
    """Add a word to user's vocabulary vault (upsert)."""
    result = await db.execute(
        select(VocabEntry)
        .where(VocabEntry.user_id == user_id, VocabEntry.word == req.word)
    )
    existing = result.scalar_one_or_none()
    if existing:
        existing.times_seen += 1
        existing.mastery_pct = min(100, existing.mastery_pct + 5)
        return existing.to_dict()
    entry = VocabEntry(user_id=user_id, word=req.word, definition=req.definition)
    db.add(entry)
    # Increment user word count
    await db.execute(
        update(User).where(User.id == user_id).values(words_learned=User.words_learned + 1)
    )
    await db.flush()
    return entry.to_dict()


# ── HEALTH ────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["system"])
async def health():
    """Health check endpoint."""
    model_loaded = ai_engine._model is not None
    return {
        "status": "ok",
        "model": "t5-small" if model_loaded else "rule-based fallback",
        "model_loaded": model_loaded,
    }


@app.get("/", tags=["system"])
async def root():
    return {"message": "LexiQuest AI Backend", "version": "2.0.0", "docs": "/docs"}


# ── EXCEPTION HANDLERS ────────────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled error: {exc}")
    return JSONResponse(status_code=500, content={"error": "Internal server error."})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, log_level="info")
