from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://filmer:filmer@localhost:5432/filmer"
    image_base: str = "https://image.tmdb.org/t/p"

    # Serving quality floor (ADR-0014); the catalogue floor was vote_count >= 100 at pull time.
    min_vote_average: float = 5.0
    min_vote_count: int = 100

    # ADR-0025: cards handed to the app per response.
    queue_size: int = 6

    # ADR-0016 scorer tunables. Block weights follow ADR-0009.
    w_mood: float = 0.55
    w_premise: float = 0.35
    w_author: float = 0.10
    repulsion: float = 0.20
    popularity_prior: float = 0.15
    inferred_mood_penalty: float = 0.05
    diversity_penalty: float = 0.30
    diversity_window: int = 3
    explore_sigma: float = 0.02
    seed_boost_until_likes: int = 3


settings = Settings()
