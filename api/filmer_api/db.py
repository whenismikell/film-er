from __future__ import annotations

from pathlib import Path

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import settings

SCHEMA = Path(__file__).with_name("schema_sessions.sql").read_text()

pool = ConnectionPool(settings.database_url, min_size=1, max_size=8, kwargs={"row_factory": dict_row}, open=False)


def init_schema() -> None:
    with pool.connection() as conn:
        conn.execute(SCHEMA)
        conn.commit()
