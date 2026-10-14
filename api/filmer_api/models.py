from __future__ import annotations

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class Provider(BaseModel):
    id: int
    name: str
    logo: str | None


class Card(BaseModel):
    tmdb_id: int
    title: str
    original_title: str | None
    original_language: str | None
    year: int | None
    runtime: int | None
    vote_average: float | None
    poster: str | None
    backdrop: str | None
    overview: str
    tagline: str
    genres: list[str]
    directors: list[str]
    cast: list[str]
    providers: dict[str, list[Provider]]   # kind -> providers for the session's region


class SearchHit(BaseModel):
    tmdb_id: int
    title: str
    year: int | None
    poster: str | None


class CreateSession(BaseModel):
    seed_tmdb_id: int
    target: Literal[15, 30, 50, 100] = 30
    region: str = Field(min_length=2, max_length=2)
    install_id: UUID | None = None


class Verdict(BaseModel):
    tmdb_id: int
    verdict: Literal["left", "right"]


class Duel(BaseModel):
    winner: int
    loser: int


class Showdown(BaseModel):
    duels: list[Duel]
    pick: int


class Feedback(BaseModel):
    stars: int = Field(ge=1, le=5)
    text: str | None = Field(default=None, max_length=2000)


class SessionState(BaseModel):
    id: UUID
    seed: Card
    target: int
    region: str
    status: Literal["swiping", "showdown", "done"]
    shortlist: list[int]
    shortlist_count: int
    reject_streak: int
    swipes: int
    pick: int | None


class SessionResponse(BaseModel):
    session: SessionState
    cards: list[Card]
