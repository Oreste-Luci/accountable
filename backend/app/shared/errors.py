"""The ways a request can be refused, and how each one is sent back."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class Blocker(BaseModel):
    """One record that's in the way of a change."""

    type: str
    id: int
    name: str


class DeleteCheck(BaseModel):
    """What a delete would run into, and what would go with the record."""

    blocking: list[Blocker] = []
    activity_count: int = 0


class NotFoundError(Exception):
    def __init__(self, what: str):
        self.detail = f"This {what} doesn't exist. It may have been deleted."


class BlockedError(Exception):
    """A change that would break a rule, with the records in its way."""

    def __init__(self, detail: str, blocking: list[Blocker] | None = None):
        self.detail = detail
        self.blocking = blocking or []


class FieldError(Exception):
    """A problem with one field, found by looking at the other records."""

    def __init__(self, field: str, message: str):
        self.field = field
        self.message = message


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotFoundError)
    def not_found(_request: Request, error: NotFoundError) -> JSONResponse:
        return JSONResponse({"detail": error.detail}, status_code=404)

    @app.exception_handler(BlockedError)
    def blocked(_request: Request, error: BlockedError) -> JSONResponse:
        blocking = [blocker.model_dump() for blocker in error.blocking]
        return JSONResponse({"detail": error.detail, "blocking": blocking}, status_code=409)

    @app.exception_handler(FieldError)
    def field(_request: Request, error: FieldError) -> JSONResponse:
        # The same shape as FastAPI's own field errors.
        problem = {"type": "value_error", "loc": ["body", error.field], "msg": error.message}
        return JSONResponse({"detail": [problem]}, status_code=422)
