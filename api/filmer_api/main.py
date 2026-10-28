from __future__ import annotations

from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from . import sessions
from .cards import _img, build_cards
from .catalog import Catalog, load_catalog
from .config import settings
from .db import init_schema, pool
from .models import Card, CreateSession, Feedback, SearchHit, SessionResponse, Showdown, Verdict

state: dict[str, Catalog] = {}
regions_cache: list[dict] = []


@asynccontextmanager
async def lifespan(app: FastAPI):
    pool.open()
    init_schema()
    state["catalog"] = load_catalog(settings.min_vote_average, settings.min_vote_count)
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT region, count(DISTINCT tmdb_id) AS films FROM availability GROUP BY region ORDER BY films DESC"
        ).fetchall()
    regions_cache[:] = [{"region": r["region"], "films": r["films"]} for r in rows if r["films"] >= 200]
    yield
    pool.close()


app = FastAPI(title="film—er API", version="0.1.0", lifespan=lifespan)
# The web replica (ADR-0026) is served from another origin on the same host.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST"], allow_headers=["*"])


def cat() -> Catalog:
    return state["catalog"]


@app.get("/health")
def health():
    return {"ok": True, "films": int(len(cat().ids))}


@app.get("/regions")
def regions():
    """Regions with meaningful on-demand availability (ADR-0008, ADR-0012). Cached at startup."""
    return regions_cache


@app.get("/search", response_model=list[SearchHit])
def search(q: str = Query(min_length=1, max_length=100), limit: int = Query(10, le=25)):
    """Seed picker: trigram similarity on title and original title, popularity as tie-break."""
    with pool.connection() as conn:
        rows = conn.execute(
            """
            SELECT tmdb_id, title, year, poster_path,
                   greatest(similarity(title, %(q)s), similarity(original_title, %(q)s)) AS sim
            FROM films
            WHERE title ILIKE %(like)s OR original_title ILIKE %(like)s OR title %% %(q)s
            ORDER BY (title ILIKE %(prefix)s) DESC, sim DESC, vote_count DESC
            LIMIT %(limit)s
            """,
            {"q": q, "like": f"%{q}%", "prefix": f"{q}%", "limit": limit},
        ).fetchall()
    return [SearchHit(tmdb_id=r["tmdb_id"], title=r["title"], year=r["year"], poster=_img(r["poster_path"], "w185")) for r in rows]


@app.get("/films/{tmdb_id}", response_model=Card)
def film(tmdb_id: int, region: str = Query("US", min_length=2, max_length=2)):
    cards = build_cards([tmdb_id], region)
    if not cards:
        from fastapi import HTTPException
        raise HTTPException(404, "film not found")
    return cards[0]


@app.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(body: CreateSession):
    return sessions.create(cat(), body)


@app.get("/sessions/{sid}", response_model=SessionResponse)
def get_session(sid: UUID):
    return sessions.get(cat(), sid)


@app.post("/sessions/{sid}/verdicts", response_model=SessionResponse)
def post_verdict(sid: UUID, body: Verdict):
    return sessions.verdict(cat(), sid, body)


@app.post("/sessions/{sid}/finish", response_model=SessionResponse)
def finish_early(sid: UUID):
    """ADR-0011: go to the showdown with the shortlist so far."""
    return sessions.early_finish(cat(), sid)


@app.post("/sessions/{sid}/showdown", response_model=SessionResponse)
def post_showdown(sid: UUID, body: Showdown):
    return sessions.showdown(cat(), sid, body)


@app.post("/sessions/{sid}/feedback")
def post_feedback(sid: UUID, body: Feedback):
    return sessions.feedback(sid, body)
