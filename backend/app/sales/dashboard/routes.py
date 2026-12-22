"""Web requests for the dashboard."""

from fastapi import APIRouter

from backend.app.sales.dashboard import service
from backend.app.sales.dashboard.schemas import Dashboard
from backend.app.shared import database

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=Dashboard)
def get_dashboard():
    with database.reading() as conn:
        return service.get_dashboard(conn)
