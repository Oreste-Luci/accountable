"""The four sales tables."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    Table,
    Text,
    false,
)

from backend.app.sales.deals.rules import STAGES

CONTACT_STATUSES = ("lead", "qualified", "customer")
LOGGED_KINDS = ("note", "call", "email")
STAGE_CHANGE = "stage_change"

metadata = MetaData()


def _timestamps() -> list[Column]:
    return [
        Column("created_at", DateTime, nullable=False),
        Column("updated_at", DateTime, nullable=False),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("website", Text),
    Column("industry", Text),
    Column("notes", Text),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("email", Text),
    Column("phone", Text),
    Column("job_title", Text),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False, index=True),
    Column("status", Text, nullable=False),
    *_timestamps(),
)
contacts.append_constraint(CheckConstraint(contacts.c.status.in_(CONTACT_STATUSES)))

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False, index=True),
    Column("main_contact_id", ForeignKey("contacts.id"), nullable=False, index=True),
    Column("stage", Text, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    # The date to put back if a won or lost deal is reopened.
    Column("expected_close_date", Date),
    # The deal's place in its stage column, 0 at the top.
    Column("position", Integer, nullable=False),
    *_timestamps(),
)
deals.append_constraint(CheckConstraint(deals.c.stage.in_(STAGES)))
deals.append_constraint(CheckConstraint(deals.c.value >= 0))
deals.append_constraint(CheckConstraint(deals.c.probability.between(0, 100)))
Index("ix_deals_stage_position", deals.c.stage, deals.c.position)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("kind", Text, nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("description", Text),
    Column("happened_at", DateTime, nullable=False, index=True),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, server_default=false()),
    Column("from_stage", Text),
    Column("to_stage", Text),
    *_timestamps(),
)
activities.append_constraint(CheckConstraint(activities.c.kind.in_((*LOGGED_KINDS, STAGE_CHANGE))))
activities.append_constraint(
    CheckConstraint(
        activities.c.contact_id.is_(None) != activities.c.deal_id.is_(None),
        name="belongs_to_a_contact_or_a_deal",
    )
)
Index("ix_activities_follow_up", activities.c.follow_up_date, activities.c.follow_up_done)
