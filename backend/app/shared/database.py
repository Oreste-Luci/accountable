"""The connection to the SQLite database."""

import os
from collections.abc import Iterator
from contextlib import contextmanager
from functools import cache
from pathlib import Path

from sqlalchemy import Connection, Engine, create_engine, event

PROJECT_ROOT = Path(__file__).resolve().parents[3]
REAL_DATABASE = PROJECT_ROOT / "data" / "accountable.db"
TEST_SUFFIX = ".test.db"

SECONDS_TO_WAIT_FOR_LOCK = 5


def database_path() -> Path:
    chosen = os.environ.get("ACCOUNTABLE_DB")
    if not chosen:
        return REAL_DATABASE
    return (PROJECT_ROOT / chosen).resolve()


def is_test_database() -> bool:
    """Only a database named "something.test.db" counts, so the real one never can."""
    return database_path().name.endswith(TEST_SUFFIX)


@cache
def engine_for(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{path}", connect_args={"timeout": SECONDS_TO_WAIT_FOR_LOCK}
    )

    @event.listens_for(engine, "connect")
    def set_up_connection(dbapi_connection, _record):
        # Python's driver would otherwise start transactions itself, and later than we need.
        dbapi_connection.isolation_level = None
        dbapi_connection.execute("PRAGMA foreign_keys = ON")
        dbapi_connection.execute("PRAGMA journal_mode = WAL")

    @event.listens_for(engine, "begin")
    def begin_transaction(connection):
        writes = connection.get_execution_options().get("writes", False)
        connection.exec_driver_sql("BEGIN IMMEDIATE" if writes else "BEGIN")

    return engine


@contextmanager
def reading() -> Iterator[Connection]:
    """One transaction that only reads."""
    with engine_for(database_path()).connect() as conn, conn.begin():
        yield conn


@contextmanager
def writing() -> Iterator[Connection]:
    """One transaction that writes. It takes the write lock at the start, so two writes
    can't both work from the same old data. Everything is saved at the end, or nothing is."""
    with engine_for(database_path()).connect() as conn:
        conn = conn.execution_options(writes=True)
        with conn.begin():
            yield conn
