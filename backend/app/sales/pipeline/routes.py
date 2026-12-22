"""Web requests for the pipeline board."""

from fastapi import APIRouter

from backend.app.sales.pipeline import service
from backend.app.sales.pipeline.schemas import Board
from backend.app.shared import database

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])


@router.get("", response_model=Board)
def get_board():
    with database.reading() as conn:
        return service.get_board(conn)
