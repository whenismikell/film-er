"""Session persistence and the verdict -> next cards loop (ADR-0005, ADR-0007, ADR-0011, ADR-0025)."""
from __future__ import annotations

import uuid

import numpy as np
from fastapi import HTTPException

from . import scorer
from .cards import build_cards
from .catalog import Catalog
from .config import settings
from .db import pool
from .models import CreateSession, Feedback, SessionResponse, SessionState, Showdown, Verdict


def _row(conn, sid: uuid.UUID) -> dict:
    s = conn.execute("SELECT * FROM sessions WHERE id = %s", (sid,)).fetchone()
    if not s:
        raise HTTPException(404, "session not found")
    return s


def _trace(conn, sid: uuid.UUID) -> tuple[list[int], list[dict]]:
    shown = [r["tmdb_id"] for r in conn.execute(
        "SELECT tmdb_id FROM shown WHERE session_id = %s ORDER BY position", (sid,)).fetchall()]
    verdicts = conn.execute(
        "SELECT tmdb_id, verdict FROM verdicts WHERE session_id = %s ORDER BY position", (sid,)).fetchall()
    return shown, verdicts


def _state(s: dict, verdicts: list[dict], region: str) -> SessionState:
    shortlist = [v["tmdb_id"] for v in verdicts if v["verdict"] == "right"]
    streak = 0
    for v in reversed(verdicts):
        if v["verdict"] == "left":
            streak += 1
        else:
            break
    return SessionState(
        id=s["id"], seed=build_cards([s["seed_tmdb_id"]], region)[0], target=s["target"], region=s["region"],
        status=s["status"], shortlist=shortlist, shortlist_count=len(shortlist), reject_streak=streak,
        swipes=len(verdicts), pick=s["pick_tmdb_id"],
    )


def _refill(conn, cat: Catalog, s: dict, shown: list[int], verdicts: list[dict]) -> list[int]:
    """Top the app's queue up to settings.queue_size cards it has not yet swiped."""
    pending = len(shown) - len(verdicts)
    need = max(0, settings.queue_size - pending)
    if need == 0 or s["status"] != "swiping":
        return []
    liked = [cat.idx[v["tmdb_id"]] for v in verdicts if v["verdict"] == "right" and v["tmdb_id"] in cat.idx]
    rejected = [cat.idx[v["tmdb_id"]] for v in verdicts if v["verdict"] == "left" and v["tmdb_id"] in cat.idx]
    shown_i = [cat.idx[t] for t in shown if t in cat.idx]
    # Deterministic per session and per step: same trace -> same cards (ADR-0003 testability).
    rng = np.random.default_rng([s["rng_seed"], len(shown)])
    picked = scorer.next_cards(cat, cat.idx[s["seed_tmdb_id"]], liked, rejected, shown_i,
                               cat.region_mask(s["region"]), need, settings, rng)
    new_ids = [int(cat.ids[i]) for i in picked]
    with conn.cursor() as cur:
        cur.executemany("INSERT INTO shown (session_id, tmdb_id, position) VALUES (%s, %s, %s)",
                        [(s["id"], t, len(shown) + k) for k, t in enumerate(new_ids)])
    return new_ids


def _respond(conn, cat: Catalog, sid: uuid.UUID) -> SessionResponse:
    s = _row(conn, sid)
    shown, verdicts = _trace(conn, sid)
    new_ids = _refill(conn, cat, s, shown, verdicts)
    conn.commit()
    judged = {v["tmdb_id"] for v in verdicts}
    queue = [t for t in shown if t not in judged] + new_ids if s["status"] == "swiping" else []
    return SessionResponse(session=_state(s, verdicts, s["region"]), cards=build_cards(queue, s["region"]))


def create(cat: Catalog, body: CreateSession) -> SessionResponse:
    if body.seed_tmdb_id not in cat.idx:
        raise HTTPException(404, "seed film not in catalogue")
    sid = uuid.uuid4()
    with pool.connection() as conn:
        conn.execute(
            "INSERT INTO sessions (id, install_id, seed_tmdb_id, target, region, rng_seed) VALUES (%s, %s, %s, %s, %s, %s)",
            (sid, body.install_id, body.seed_tmdb_id, body.target, body.region.upper(), int(np.random.randint(0, 2**31 - 1))),
        )
        return _respond(conn, cat, sid)


def get(cat: Catalog, sid: uuid.UUID) -> SessionResponse:
    with pool.connection() as conn:
        return _respond(conn, cat, sid)


def verdict(cat: Catalog, sid: uuid.UUID, body: Verdict) -> SessionResponse:
    with pool.connection() as conn:
        s = _row(conn, sid)
        if s["status"] != "swiping":
            raise HTTPException(409, "round is over")
        shown, verdicts = _trace(conn, sid)
        if body.tmdb_id not in shown:
            raise HTTPException(400, "film was not shown in this session")
        if body.tmdb_id not in {v["tmdb_id"] for v in verdicts}:   # idempotent re-send
            conn.execute("INSERT INTO verdicts (session_id, tmdb_id, verdict, position) VALUES (%s, %s, %s, %s)",
                         (sid, body.tmdb_id, body.verdict, len(verdicts)))
            verdicts.append({"tmdb_id": body.tmdb_id, "verdict": body.verdict})
        shortlist = sum(1 for v in verdicts if v["verdict"] == "right")
        if shortlist >= s["target"]:
            conn.execute("UPDATE sessions SET status = 'showdown', updated_at = now() WHERE id = %s", (sid,))
        conn.commit()
        return _respond(conn, cat, sid)


def early_finish(cat: Catalog, sid: uuid.UUID) -> SessionResponse:
    with pool.connection() as conn:
        s = _row(conn, sid)
        _, verdicts = _trace(conn, sid)
        shortlist = [v["tmdb_id"] for v in verdicts if v["verdict"] == "right"]
        if not shortlist:
            raise HTTPException(409, "shortlist is empty")
        if s["status"] == "swiping":
            if len(shortlist) == 1:   # ADR-0006: a single film is the pick
                conn.execute("UPDATE sessions SET status = 'done', pick_tmdb_id = %s, updated_at = now() WHERE id = %s",
                             (shortlist[0], sid))
            else:
                conn.execute("UPDATE sessions SET status = 'showdown', updated_at = now() WHERE id = %s", (sid,))
        conn.commit()
        return _respond(conn, cat, sid)


def showdown(cat: Catalog, sid: uuid.UUID, body: Showdown) -> SessionResponse:
    with pool.connection() as conn:
        s = _row(conn, sid)
        _, verdicts = _trace(conn, sid)
        shortlist = {v["tmdb_id"] for v in verdicts if v["verdict"] == "right"}
        if body.pick not in shortlist or any(d.winner not in shortlist or d.loser not in shortlist for d in body.duels):
            raise HTTPException(400, "showdown references films outside the shortlist")
        if len(body.duels) != len(shortlist) - 1:
            raise HTTPException(400, f"winner-stays needs exactly {len(shortlist) - 1} duels")
        conn.execute("DELETE FROM duels WHERE session_id = %s", (sid,))
        with conn.cursor() as cur:
            cur.executemany("INSERT INTO duels (session_id, position, winner, loser) VALUES (%s, %s, %s, %s)",
                            [(sid, k, d.winner, d.loser) for k, d in enumerate(body.duels)])
        conn.execute("UPDATE sessions SET status = 'done', pick_tmdb_id = %s, updated_at = now() WHERE id = %s",
                     (body.pick, sid))
        conn.commit()
        return _respond(conn, cat, sid)


def feedback(sid: uuid.UUID, body: Feedback) -> dict:
    with pool.connection() as conn:
        _row(conn, sid)
        conn.execute(
            """INSERT INTO feedback (session_id, stars, text) VALUES (%s, %s, %s)
               ON CONFLICT (session_id) DO UPDATE SET stars = EXCLUDED.stars, text = EXCLUDED.text""",
            (sid, body.stars, body.text),
        )
        conn.commit()
    return {"ok": True}
