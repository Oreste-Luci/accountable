"""Starts the app."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from sqlalchemy import inspect

from backend.app.sales import sample_data
from backend.app.sales.activities.routes import router as activities_router
from backend.app.sales.contacts.routes import router as contacts_router
from backend.app.sales.dashboard.routes import router as dashboard_router
from backend.app.sales.deals.routes import router as deals_router
from backend.app.sales.organizations.routes import router as organizations_router
from backend.app.sales.pipeline.routes import router as pipeline_router
from backend.app.sales.tables import metadata
from backend.app.shared import database
from backend.app.shared.errors import add_error_handlers

# There's no sign-in, so only this computer's own addresses are answered. Otherwise another
# website could point its name at this computer and read the data (DNS rebinding).
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]


def prepare_database() -> None:
    """Creates and fills a new database. One that already has tables is left alone.

    It's all one transaction, so if this is interrupted the next start does it again.
    """
    with database.writing() as conn:
        if not inspect(conn).get_table_names():
            metadata.create_all(conn)
            sample_data.fill(conn)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    prepare_database()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=ALLOWED_HOSTS)
add_error_handlers(app)
app.include_router(organizations_router)
app.include_router(contacts_router)
app.include_router(deals_router)
app.include_router(activities_router)
app.include_router(pipeline_router)
app.include_router(dashboard_router)


@app.get("/api/health")
def health() -> dict[str, str]:
    """Whether the backend is ready, and whether it's on a test database."""
    return {"status": "ok", "database": "test" if database.is_test_database() else "real"}
