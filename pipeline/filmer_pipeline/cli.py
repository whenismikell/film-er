"""film—er pipeline CLI. Run steps in order, or `all`."""
from __future__ import annotations

import typer

app = typer.Typer(no_args_is_help=True, help="Offline feature pipeline for film—er (ADR-0019).")


@app.command()
def catalogue(rediscover: bool = typer.Option(False, help="Ignore cached discovery ids")):
    """1. Pull the TMDB catalogue above the vote-count floor, with keywords, credits, providers."""
    from .tmdb import run_catalogue
    from .catalogue import run_catalogue_frames
    run_catalogue(rediscover=rediscover)
    run_catalogue_frames()


@app.command()
def frames():
    """1b. Rebuild films.parquet / availability.parquet from the raw jsonl without hitting TMDB."""
    from .catalogue import run_catalogue_frames
    run_catalogue_frames()


@app.command()
def genome():
    """2. Join MovieLens Tag Genome to TMDB ids; compute MovieLens rating stats."""
    from .movielens import run_genome
    run_genome()


@app.command()
def embed():
    """3. Premise block: sentence embeddings of composed TMDB text."""
    from .embed import run_embed
    run_embed()


@app.command()
def infer():
    """4. Mood block: real genome where available, k-NN inferred elsewhere; PCA to 128 dims."""
    from .infer import run_infer
    run_infer()


@app.command()
def validate(seed: str = "Drive", year: int = 2011, top: int = 15):
    """5. Drive anchor check (ADR-0009)."""
    from .validate import run_validate
    run_validate(seed, year, top)


@app.command()
def load(dsn: str = typer.Option(None, help="Postgres DSN; defaults to DATABASE_URL")):
    """6. Load everything into Postgres + pgvector."""
    from . import config
    from .load import run_load
    run_load(dsn or config.DATABASE_URL)


@app.command("all")
def run_all():
    """Steps 1-5 in order (load is separate)."""
    catalogue(False); genome(); embed(); infer(); validate()
