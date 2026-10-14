# ADR-0020: Backend and pipeline in Python; Postgres with pgvector as the single store

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The backend (ADR-0004, ADR-0018) needs an API, a vector store, availability data and an offline feature pipeline (ADR-0019). Python has the best free tooling for embeddings and numerical work.

## Decision
- **Pipeline**: Python scripts producing film vectors and metadata, run on the owner's Mac, loaded into the server's database.
- **API**: Python web service (FastAPI or equivalent) in a container on the Hetzner server.
- **Store**: one Postgres database with the pgvector extension holding catalogue, vectors, availability by region, and session feedback.

## Consequences
- One language for everything server-side; one database to back up.
- Swift stays exclusively on the client (ADR-0001).
- Vector similarity in SQL where convenient, but per-swipe scoring (ADR-0016) is done in memory in the API process since the pool is tens of thousands of small vectors.
