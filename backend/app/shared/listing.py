"""Search, sort and pages, for any table."""

from collections.abc import Sequence
from typing import Annotated, Literal

from fastapi import Query
from pydantic import BaseModel
from sqlalchemy import Connection, Select, Text, func, or_, select
from sqlalchemy.sql import ColumnElement

PAGE_SIZE = 25
OPTIONS_SIZE = 20

Direction = Literal["asc", "desc"]
Search = Annotated[str, Query(max_length=200)]
PageNumber = Annotated[int, Query(ge=1, le=1_000_000)]


class Page[Row](BaseModel):
    items: list[Row]
    total: int
    page: int
    page_size: int


def matching(query: Select, text: str, columns: Sequence[ColumnElement]) -> Select:
    """Keeps the rows with the text anywhere in any of the columns, ignoring case."""
    text = text.strip()
    if not text:
        return query
    return query.where(or_(*(column.icontains(text, autoescape=True) for column in columns)))


def sorted_by(
    query: Select, column: ColumnElement, direction: Direction, id_column: ColumnElement
) -> Select:
    """Sorts ignoring capitals, with blanks last. The id settles ties, so that no row is
    repeated or skipped between pages."""
    key = func.lower(column) if isinstance(column.type, Text) else column
    return query.order_by(
        column.is_(None), key.desc() if direction == "desc" else key.asc(), id_column
    )


def read_page(conn: Connection, query: Select, page: int) -> dict:
    """One page of rows. A page past the end gives the last one."""
    total = conn.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    last_page = max(1, -(-total // PAGE_SIZE))
    page = min(page, last_page)
    rows = conn.execute(query.limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE)).mappings()
    return {
        "items": [dict(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": PAGE_SIZE,
    }
