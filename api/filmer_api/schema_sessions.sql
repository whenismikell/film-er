-- Session tables for the API (ADR-0005, ADR-0010, ADR-0025). Catalogue tables come from the pipeline.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS films_title_trgm ON films USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS films_original_title_trgm ON films USING gin (original_title gin_trgm_ops);

CREATE TABLE IF NOT EXISTS sessions (
    id              uuid PRIMARY KEY,
    install_id      uuid,
    seed_tmdb_id    integer NOT NULL REFERENCES films(tmdb_id),
    target          smallint NOT NULL CHECK (target IN (15, 30, 50, 100)),
    region          char(2) NOT NULL,
    status          text NOT NULL DEFAULT 'swiping',  -- swiping | showdown | done
    pick_tmdb_id    integer REFERENCES films(tmdb_id),
    rng_seed        integer NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shown (
    session_id  uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    tmdb_id     integer NOT NULL,
    position    integer NOT NULL,
    PRIMARY KEY (session_id, tmdb_id)
);

CREATE TABLE IF NOT EXISTS verdicts (
    session_id  uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    tmdb_id     integer NOT NULL,
    verdict     text NOT NULL CHECK (verdict IN ('left', 'right')),
    position    integer NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (session_id, tmdb_id)
);

CREATE TABLE IF NOT EXISTS duels (
    session_id  uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    position    integer NOT NULL,
    winner      integer NOT NULL,
    loser       integer NOT NULL,
    PRIMARY KEY (session_id, position)
);

CREATE TABLE IF NOT EXISTS feedback (
    session_id  uuid PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
    stars       smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
    text        text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
