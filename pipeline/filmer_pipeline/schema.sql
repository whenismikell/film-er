-- film—er catalogue schema (ADR-0020). Idempotent.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS films (
    tmdb_id             integer PRIMARY KEY,
    imdb_id             text,
    title               text NOT NULL,
    original_title      text,
    original_language   text,
    release_date        date,
    year                smallint,
    runtime             smallint,
    overview            text,
    tagline             text,
    genres              text[] NOT NULL DEFAULT '{}',
    keywords            text[] NOT NULL DEFAULT '{}',
    directors           text[] NOT NULL DEFAULT '{}',
    writers             text[] NOT NULL DEFAULT '{}',
    composers           text[] NOT NULL DEFAULT '{}',
    cinematographers    text[] NOT NULL DEFAULT '{}',
    "cast"              text[] NOT NULL DEFAULT '{}',
    vote_average        real,
    vote_count          integer,
    popularity          real,
    poster_path         text,
    backdrop_path       text,
    ml_n_ratings        integer,
    ml_mean_rating      real,
    mood_conf           real NOT NULL DEFAULT 0,   -- 1.0 = real Tag Genome, <1 = inferred
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS film_vectors (
    tmdb_id     integer PRIMARY KEY REFERENCES films(tmdb_id) ON DELETE CASCADE,
    premise     vector(384) NOT NULL,
    mood        vector(128) NOT NULL,
    mood_full   halfvec(1128) NOT NULL
);

CREATE TABLE IF NOT EXISTS availability (
    tmdb_id        integer NOT NULL REFERENCES films(tmdb_id) ON DELETE CASCADE,
    region         char(2) NOT NULL,
    kind           text NOT NULL,          -- flatrate | rent | buy | free | ads
    provider_id    integer NOT NULL,
    provider_name  text NOT NULL,
    logo_path      text,
    PRIMARY KEY (tmdb_id, region, kind, provider_id)
);
CREATE INDEX IF NOT EXISTS availability_region_idx ON availability (region, tmdb_id);

CREATE TABLE IF NOT EXISTS genome_tags (
    position  smallint PRIMARY KEY,   -- column index into film_vectors.mood_full
    tag       text NOT NULL
);
