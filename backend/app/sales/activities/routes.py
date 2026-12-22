"""Web requests for activities and timelines."""

from fastapi import APIRouter

from backend.app.sales.activities import service
from backend.app.sales.activities.schemas import ActivityIn, ActivityOut, ActivityUpdate, FollowUp
from backend.app.shared import database
from backend.app.shared.fields import PathId

router = APIRouter(prefix="/api", tags=["activities"])


@router.get("/contacts/{contact_id}/timeline", response_model=list[ActivityOut])
def contact_timeline(contact_id: PathId):
    with database.reading() as conn:
        return service.contact_timeline(conn, contact_id)


@router.get("/deals/{deal_id}/timeline", response_model=list[ActivityOut])
def deal_timeline(deal_id: PathId):
    with database.reading() as conn:
        return service.deal_timeline(conn, deal_id)


@router.post("/activities", response_model=ActivityOut, status_code=201)
def log_activity(details: ActivityIn):
    with database.writing() as conn:
        return service.log_activity(conn, details)


@router.put("/activities/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: PathId, details: ActivityUpdate):
    with database.writing() as conn:
        return service.update_activity(conn, activity_id, details)


@router.patch("/activities/{activity_id}/follow-up", response_model=ActivityOut)
def finish_follow_up(activity_id: PathId, follow_up: FollowUp):
    with database.writing() as conn:
        return service.finish_follow_up(conn, activity_id, follow_up.done)


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: PathId) -> None:
    with database.writing() as conn:
        service.delete_activity(conn, activity_id)
