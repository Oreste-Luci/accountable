"""Kinds of field that the request schemas share."""

from typing import Annotated

from fastapi import Path
from pydantic import AfterValidator, Field, StringConstraints

LARGEST_ID = 2**63 - 1

# An id in a web address.
PathId = Annotated[int, Path(ge=1, le=LARGEST_ID)]

# An id in a request's body.
RecordId = Annotated[int, Field(ge=1, le=LARGEST_ID)]

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]


def _blank_to_none(text: str | None) -> str | None:
    return text or None


OptionalText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)] | None,
    AfterValidator(_blank_to_none),
]
OptionalLongText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)] | None,
    AfterValidator(_blank_to_none),
]
