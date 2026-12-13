"""
models.py — SQLAlchemy ORM models for LexiQuest AI.
"""
import json
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey, Integer, String, Text, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    """Registered player."""
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(128), unique=True, index=True, nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(256), nullable=False)
    avatar: Mapped[str] = mapped_column(String(8), default="🦉")

    # Gameplay stats
    xp: Mapped[int] = mapped_column(Integer, default=0)
    coins: Mapped[int] = mapped_column(Integer, default=500)
    streak: Mapped[int] = mapped_column(Integer, default=0)
    wins: Mapped[int] = mapped_column(Integer, default=0)
    total_answers: Mapped[int] = mapped_column(Integer, default=0)
    correct_answers: Mapped[int] = mapped_column(Integer, default=0)
    words_learned: Mapped[int] = mapped_column(Integer, default=0)
    sessions_played: Mapped[int] = mapped_column(Integer, default=0)

    # Computed level (cached, updated on XP change)
    level: Mapped[int] = mapped_column(Integer, default=1)

    is_guest: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_active: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    game_sessions: Mapped[list["GameSession"]] = relationship(
        "GameSession", back_populates="host", lazy="select"
    )
    vocab_entries: Mapped[list["VocabEntry"]] = relationship(
        "VocabEntry", back_populates="user", lazy="select"
    )

    @property
    def accuracy(self) -> float:
        if self.total_answers == 0:
            return 0.0
        return round(self.correct_answers / self.total_answers * 100, 1)

    def recalculate_level(self) -> None:
        self.level = max(1, self.xp // 1000 + 1)

    def to_safe_dict(self) -> dict:
        """Return public-safe dict (no password hash)."""
        return {
            "id": self.id,
            "username": self.username,
            "avatar": self.avatar,
            "xp": self.xp,
            "coins": self.coins,
            "streak": self.streak,
            "wins": self.wins,
            "level": self.level,
            "words_learned": self.words_learned,
            "sessions_played": self.sessions_played,
            "total_answers": self.total_answers,
            "correct_answers": self.correct_answers,
            "accuracy": self.accuracy,
            "is_guest": self.is_guest,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class GameSession(Base):
    """A single play session (solo or multiplayer)."""
    __tablename__ = "game_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    mode: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    room_code: Mapped[Optional[str]] = mapped_column(String(8), nullable=True, index=True)
    is_multiplayer: Mapped[bool] = mapped_column(Boolean, default=False)

    # Store participant list and scores as JSON strings
    participants_json: Mapped[str] = mapped_column(Text, default="[]")
    scores_json: Mapped[str] = mapped_column(Text, default="{}")

    host_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    host: Mapped[Optional["User"]] = relationship("User", back_populates="game_sessions")

    xp_awarded: Mapped[int] = mapped_column(Integer, default=0)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    @property
    def participants(self) -> list:
        try:
            return json.loads(self.participants_json)
        except Exception:
            return []

    @participants.setter
    def participants(self, value: list) -> None:
        self.participants_json = json.dumps(value)

    @property
    def scores(self) -> dict:
        try:
            return json.loads(self.scores_json)
        except Exception:
            return {}

    @scores.setter
    def scores(self, value: dict) -> None:
        self.scores_json = json.dumps(value)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "mode": self.mode,
            "room_code": self.room_code,
            "is_multiplayer": self.is_multiplayer,
            "participants": self.participants,
            "scores": self.scores,
            "host_id": self.host_id,
            "xp_awarded": self.xp_awarded,
            "completed": self.completed,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class VocabEntry(Base):
    """Words learned by a user, stored in their vault."""
    __tablename__ = "vocab_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    word: Mapped[str] = mapped_column(String(128), nullable=False)
    definition: Mapped[str] = mapped_column(Text, default="")
    mastery_pct: Mapped[int] = mapped_column(Integer, default=40)
    times_seen: Mapped[int] = mapped_column(Integer, default=1)
    added_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped["User"] = relationship("User", back_populates="vocab_entries")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "word": self.word,
            "definition": self.definition,
            "mastery_pct": self.mastery_pct,
            "times_seen": self.times_seen,
            "added_at": self.added_at.isoformat() if self.added_at else None,
        }
