"""Web requests for deals."""

from fastapi import APIRouter

from backend.app.sales.deals import service
from backend.app.sales.deals.schemas import (
    DealIn,
    DealMove,
    DealOption,
    DealOut,
    DealSort,
    DealUpdate,
    Stage,
)
from backend.app.shared import database
from backend.app.shared.errors import DeleteCheck
from backend.app.shared.fields import PathId
from backend.app.shared.listing import Direction, Page, PageNumber, Search

router = APIRouter(prefix="/api/deals", tags=["deals"])


@router.get("", response_model=Page[DealOut])
def list_deals(
    q: Search = "",
    stage: Stage | None = None,
    sort: DealSort = "name",
    dir: Direction = "asc",
    page: PageNumber = 1,
):
    with database.reading() as conn:
        return service.list_deals(conn, q, stage, sort, dir, page)


# Before the {deal_id} routes, so that "options" isn't read as an id.
@router.get("/options", response_model=list[DealOption])
def list_options(q: Search = ""):
    with database.reading() as conn:
        return service.list_options(conn, q)


@router.post("", response_model=DealOut, status_code=201)
def add_deal(details: DealIn):
    with database.writing() as conn:
        return service.add_deal(conn, details)


@router.get("/{deal_id}", response_model=DealOut)
def get_deal(deal_id: PathId):
    with database.reading() as conn:
        return service.get_deal(conn, deal_id)


@router.put("/{deal_id}", response_model=DealOut)
def update_deal(deal_id: PathId, details: DealUpdate):
    with database.writing() as conn:
        return service.update_deal(conn, deal_id, details)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: PathId) -> None:
    with database.writing() as conn:
        service.delete_deal(conn, deal_id)


@router.get("/{deal_id}/delete-check", response_model=DeleteCheck)
def check_delete(deal_id: PathId):
    with database.reading() as conn:
        return service.check_delete(conn, deal_id)


@router.post("/{deal_id}/move", response_model=DealOut)
def move_deal(deal_id: PathId, move: DealMove):
    with database.writing() as conn:
        return service.move_deal(conn, deal_id, move)
