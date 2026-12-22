"""The sample data, and a much larger set for checking speed.

Every date is set relative to today, and the random seed is fixed, so the data always looks
current and two runs on the same day give exactly the same records.
"""

import re
from datetime import date, datetime, time, timedelta
from random import Random

from sqlalchemy import Connection, delete, insert

from backend.app.sales.deals.rules import CLOSED_STAGES, OPEN_STAGES, USUAL_PROBABILITY
from backend.app.sales.tables import STAGE_CHANGE, activities, contacts, deals, organizations
from backend.app.shared import clock

SEED = 2026

ORGANIZATIONS = [
    ("Corvid Software", "Software"),
    ("Halden Freight", "Logistics"),
    ("Okafor Manufacturing", "Manufacturing"),
    ("Brightwater Clinics", "Healthcare"),
    ("Larkspur Retail", "Retail"),
    ("Atlas Ledger Finance", "Finance"),
    ("Fennick Systems", "Software"),
    ("Tidewell Health", "Healthcare"),
    ("Pemberton Tools", "Manufacturing"),
    ("Quarry Lane Outfitters", "Retail"),
    ("Northgate Haulage", "Logistics"),
    ("Silverbirch Capital", "Finance"),
    ("Copperfield Foods", "Manufacturing"),
    ("Juniper Analytics", "Software"),
    ("Harbour Street Books", "Retail"),
    ("Redmayne Logistics", "Logistics"),
    ("Willowbank Dental", "Healthcare"),
    ("Castle Row Insurance", "Finance"),
    ("Ironbridge Castings", "Manufacturing"),
    ("Papertrail Apps", "Software"),
    ("Greenacre Garden Centres", "Retail"),
    ("Swiftwater Couriers", "Logistics"),
    ("Meridian Care Homes", "Healthcare"),
    ("Foxglove Payments", "Finance"),
    ("Blue Kite Studio", "Software"),
]

ORGANIZATION_NOTES = [
    "Prefers to talk by phone. Budget year starts in April.",
    "Three sites. All purchasing goes through head office.",
    "Came to us through a referral.",
    "Needs two quotes before signing anything.",
    "Long-standing customer, reviews its suppliers each autumn.",
]

FIRST_NAMES = """
Priya Marcus Ngozi Hannah Sofia Daniel Elena Amara Gareth Tom Ingrid Kwame Lucy Mateo Aisha
Oliver Yuki Fatima Callum Beatriz Samir Niamh Viktor Chloe Rohan Grace Emeka Astrid Leo Maya
Hugo Zainab Patrick Simone Arjun Freya Joao Keiko Dylan Nadia
""".split()

LAST_NAMES = """
Raman Bell Okafor Moore Lindqvist Price Duarte Chen Lowe Askew Larsen Mensah Whitfield Rojas
Siddiqui Grant Tanaka Haddad Fraser Costa Patel Byrne Novak Martin Shah Holloway Eze Berg
Sinclair Torres Laurent Yusuf Doyle Fischer Mehta Dalton Silva Mori Evans Rahman
""".split()

JOB_TITLES = [
    "Operations Director",
    "Head of Purchasing",
    "IT Manager",
    "Finance Director",
    "Managing Director",
    "Project Manager",
    "Office Manager",
    "Customer Service Manager",
]

DEAL_NAMES = {
    "Software": [
        "Enterprise renewal", "Annual support plan", "Data migration project",
        "Developer seats", "Security review", "Analytics licence", "Reporting add-on",
    ],
    "Logistics": [
        "Fleet tracking licences", "Warehouse scanners rollout", "Route planning suite",
        "Driver app pilot", "Depot Wi-Fi survey", "Parcel tracking portal", "Loading bay screens",
    ],
    "Manufacturing": [
        "Shop floor tablets", "Quality audit tooling", "Inventory module",
        "Spare parts portal", "Tooling ERP connector", "Training days", "Maintenance planner",
    ],
    "Healthcare": [
        "Multi-site licence", "Patient portal upgrade", "Compliance package",
        "Clinic scheduling pilot", "Telehealth add-on", "Staff rota system", "Clinic tablets",
    ],
    "Retail": [
        "POS integration", "Store analytics trial", "Kiosk rollout",
        "Seasonal staffing app", "Field kit refresh", "Loyalty scheme launch", "Online shop refresh",
    ],
    "Finance": [
        "Ledger sync add-on", "Payments gateway", "Reporting workspace",
        "Audit trail package", "Client onboarding portal", "Fraud alerts pilot", "Card terminal upgrade",
    ],
}  # fmt: skip

PAST_ACTIVITIES = {
    "note": [
        "Wants everything in one system before the next financial year.",
        "Decision sits with the finance team. Our contact will put the case to them.",
        "Comparing us with one other supplier.",
        "Current contract runs out in the spring.",
        "Happy with the trial so far. Asked for two more logins.",
        "New site opening soon, so the order may grow.",
        "Asked us to keep the first phase small.",
    ],
    "call": [
        "Talked through the price. They're comfortable with it.",
        "Agreed to start with one team and add the rest later.",
        "Went over the timeline. They'd like to start next quarter.",
        "Answered questions about training and support.",
        "Good first call. They'd like to see a demo.",
        "Agreed a three-year term. Wants a price for 250 seats.",
        "Checked in after the demo. The team liked the reports.",
    ],
    "email": [
        "Sent the updated security answers.",
        "Sent the proposal and the price list.",
        "Shared two case studies from similar companies.",
        "Sent the meeting notes and the next steps.",
        "Received their list of requirements.",
        "Sent a revised quote with the volume discount.",
        "Confirmed the date for the site visit.",
    ],
}

TASKS = [
    ("email", "Send the revised quote"),
    ("call", "Call about the renewal terms"),
    ("email", "Chase the signed contract"),
    ("call", "Demo for the operations team"),
    ("call", "Check on budget approval"),
    ("call", "Intro call with the new finance director"),
    ("email", "Send the case studies"),
    ("note", "Prepare prices for the second site"),
    ("email", "Share the implementation plan"),
    ("call", "Ask about the start date"),
    ("note", "Book the site visit"),
    ("email", "Send the training options"),
    ("call", "Follow up on the demo"),
    ("email", "Reply about data protection"),
    ("call", "Agree the order of the rollout"),
    ("note", "Draft the support agreement"),
    ("call", "Confirm the number of users"),
    ("email", "Send the references they asked for"),
]

# Deal values in US dollars, used in turn so that every stage gets a mix of sizes.
DEAL_VALUES = [
    24_000, 31_000, 18_500, 72_000, 12_400, 54_500, 9_800, 41_000, 46_000, 118_000,
    38_500, 6_200, 27_300, 64_000, 22_000, 36_800, 15_900, 2_900, 48_200, 29_500,
    84_000, 34_500, 12_800, 58_000, 8_700, 52_000, 21_500, 17_200, 95_000,
]  # fmt: skip

# Days from today for the follow-ups that aren't done.
OVERDUE_DAYS = [-1, -2, -3, -5, -7, -9, -12, -16]
DUE_SOON_DAYS = [0, 1, 1, 3, 4, 6, 8, 10, 12, 14]

WON_PER_MONTH = [1, 1, 2, 1, 2, 1, 3, 1, 2, 2, 3, 1]

# The stages each open deal has been through, ending where it is now.
OPEN_PATHS = (
    [["new"]] * 9
    + [["new", "qualified"]] * 8
    + [["new", "qualified", "proposal"]] * 6
    + [["new", "qualified", "proposal", "negotiation", "proposal"]]
    + [["new", "qualified", "proposal", "negotiation"]] * 5
    + [["new", "proposal", "negotiation"]]
)
LATE_OPEN_DEALS = {3: 9, 12: 6, 18: 13, 19: 4, 25: 2}  # place in OPEN_PATHS: days late

WON_PATH = ["new", "qualified", "proposal", "negotiation", "won"]
LOST_PATHS = [
    ["new", "lost"],
    ["new", "qualified", "lost"],
    ["new", "qualified", "lost"],
    ["new", "qualified", "proposal", "lost"],
    ["new", "qualified", "proposal", "lost"],
    ["new", "qualified", "proposal", "lost"],
    ["new", "qualified", "proposal", "negotiation", "lost"],
    ["new", "qualified", "proposal", "negotiation", "lost"],
    ["new", "qualified", "proposal", "negotiation", "lost"],
    ["new", "qualified", "lost"],
]
LOST_DAYS_AGO = [12, 34, 61, 85, 118, 150, 189, 224, 262, 300]


def fill(conn: Connection) -> None:
    """Adds the sample data to empty tables."""
    _SampleData(clock.today()).save(conn)


def empty(conn: Connection) -> None:
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))


class _SampleData:
    def __init__(self, today: date):
        self.today = today
        self.random = Random(SEED)
        self.organizations = self._make_organizations()
        self.contacts = self._make_contacts()
        self.deals: list[dict] = []
        self.activities: list[dict] = []
        self._make_deals()
        self._set_positions()
        self._set_contact_statuses()
        self._make_follow_ups()
        self._make_past_activities()

    def save(self, conn: Connection) -> None:
        self.activities.sort(key=lambda activity: activity["happened_at"])
        conn.execute(insert(organizations), self.organizations)
        conn.execute(insert(contacts), self.contacts)
        conn.execute(insert(deals), self.deals)
        conn.execute(insert(activities), self.activities)

    # Helpers

    def _days_ago(self, days: int) -> date:
        return self.today - timedelta(days=days)

    def _working_time(self, day: date) -> datetime:
        """Some time in the working day. Today's are early, so they're rarely still to come."""
        if day >= self.today:
            return datetime.combine(day, time(7, 30))
        return datetime.combine(day, time(self.random.randint(8, 17), self.random.randrange(0, 60, 5)))

    def _stamps(self, day: date) -> dict:
        at = self._working_time(day)
        return {"created_at": at, "updated_at": at}

    # Records

    def _make_organizations(self) -> list[dict]:
        return [
            {
                "id": number,
                "name": name,
                "website": f"www.{_slug(name)}.example",
                "industry": industry,
                "notes": self.random.choice(ORGANIZATION_NOTES) if number % 2 else None,
                **self._stamps(self._days_ago(self.random.randint(620, 900))),
            }
            for number, (name, industry) in enumerate(ORGANIZATIONS, start=1)
        ]

    def _make_contacts(self) -> list[dict]:
        """80 contacts: three at each organization, and a fourth at the first five."""
        made = []
        for number in range(1, 81):
            organization = self.organizations[(number - 1) % 25]
            first = FIRST_NAMES[(number - 1) % 40]
            last = LAST_NAMES[(number - 1 + (number - 1) // 40 * 7) % 40]
            made.append(
                {
                    "id": number,
                    "name": f"{first} {last}",
                    "email": f"{first}.{last}@{_slug(organization['name'])}.example".lower(),
                    "phone": f"+1 555 01{number:02d}",
                    "job_title": JOB_TITLES[((number - 1) % 25 + (number - 1) // 25 * 3) % len(JOB_TITLES)],
                    "organization_id": organization["id"],
                    "status": "lead",
                    **self._stamps(self._days_ago(self.random.randint(500, 610))),
                }
            )
        return made

    def _contact_at(self, organization_index: int, which: int) -> dict:
        return self.contacts[organization_index % 25 + 25 * which]

    def _make_deals(self) -> None:
        self._make_won_deals()
        for number, (path, days_ago) in enumerate(zip(LOST_PATHS, LOST_DAYS_AGO)):
            closed = self._days_ago(days_ago)
            self._add_deal(self._contact_at(number + 15, 1), path, closed, lasted=40 + 9 * number)

        for number, path in enumerate(OPEN_PATHS):
            contact = self._contact_at(number, 0 if number % 3 == 0 else 1)
            if number in LATE_OPEN_DEALS:
                close_date = self._days_ago(LATE_OPEN_DEALS[number])
            else:
                close_date = self.today + timedelta(days=self.random.randint(6, 110))
            lasted = 12 + 22 * len(path) + self.random.randint(0, 25)
            self._add_deal(contact, path, close_date, lasted)

    def _make_won_deals(self) -> None:
        number = 0
        for month, count in zip(clock.last_12_months(self.today), WON_PER_MONTH):
            is_this_month = month == clock.last_12_months(self.today)[-1]
            # This month's deals closed by yesterday, or today if it's the first of the month.
            last_day = max(1, self.today.day - 1) if is_this_month else 28
            for _ in range(count):
                closed = month.replace(day=self.random.randint(max(1, last_day - 20), last_day))
                contact = self._contact_at(number * 3, 0)
                self._add_deal(contact, WON_PATH, closed, lasted=self.random.randint(45, 130))
                number += 1

    def _add_deal(self, contact: dict, path: list[str], close_date: date, lasted: int) -> None:
        """Adds a deal with a history that took it along the path.

        `lasted` is the days from its creation until it closed, or until today if it's open.
        """
        stage = path[-1]
        is_closed = stage in CLOSED_STAGES
        organization = self.organizations[contact["organization_id"] - 1]
        created = (close_date if is_closed else self.today) - timedelta(days=lasted)
        created_at = self._working_time(created)
        deal_id = len(self.deals) + 1
        expected = close_date + timedelta(days=self.random.randint(5, 30)) if is_closed else None
        deal = {
            "id": deal_id,
            "name": self._deal_name(organization),
            "organization_id": organization["id"],
            "main_contact_id": contact["id"],
            "stage": stage,
            "value": DEAL_VALUES[deal_id % len(DEAL_VALUES)],
            "probability": self._probability(stage),
            "close_date": close_date,
            "expected_close_date": expected,
            "created_at": created_at,
            "updated_at": created_at,
        }
        self.deals.append(deal)

        # A closed deal's last move falls on its close date, and an open one's is recent.
        # The others are spread out before it.
        moves = len(path) - 1
        since_last_move = 0 if is_closed else 1 + deal_id * 5 % 28
        for number, (old, new) in enumerate(zip(path, path[1:]), start=1):
            day = created + timedelta(days=(lasted - since_last_move) * number // moves)
            at = self._working_time(day)
            deal["updated_at"] = at
            self.activities.append(
                _activity(STAGE_CHANGE, at, deal_id=deal_id, from_stage=old, to_stage=new)
            )

    def _deal_name(self, organization: dict) -> str:
        """The first name for the industry that this organization doesn't have yet."""
        taken = {d["name"] for d in self.deals if d["organization_id"] == organization["id"]}
        names = DEAL_NAMES[organization["industry"]]
        start = self.random.randrange(len(names))
        return next(name for name in names[start:] + names[:start] if name not in taken)

    def _probability(self, stage: str) -> int:
        """The stage's usual one, except for a few open deals where it was set by hand."""
        usual = USUAL_PROBABILITY[stage]
        if stage in OPEN_STAGES and len(self.deals) % 7 == 0:
            return usual + 5
        return usual

    def _set_positions(self) -> None:
        """Open deals are in the order they were added. Won and lost ones are newest first."""
        for stage in USUAL_PROBABILITY:
            column = [deal for deal in self.deals if deal["stage"] == stage]
            if stage in CLOSED_STAGES:
                column.sort(key=lambda deal: deal["close_date"], reverse=True)
            for position, deal in enumerate(column):
                deal["position"] = position

    def _set_contact_statuses(self) -> None:
        """Someone who has bought is a customer, and someone with a serious deal is qualified."""
        by_id = {contact["id"]: contact for contact in self.contacts}
        for deal in self.deals:
            contact = by_id[deal["main_contact_id"]]
            if deal["stage"] == "won":
                contact["status"] = "customer"
            elif contact["status"] == "lead" and deal["stage"] != "new":
                contact["status"] = "qualified"

    def _make_follow_ups(self) -> None:
        open_deals = [deal for deal in self.deals if deal["stage"] in OPEN_STAGES]
        for number, (days, (kind, text)) in enumerate(zip(OVERDUE_DAYS + DUE_SOON_DAYS, TASKS)):
            due = self.today + timedelta(days=days)
            logged = min(due - timedelta(days=4), self._days_ago(1 + number % 6))
            deal = open_deals[(number * 7 + 2) % len(open_deals)]
            # Most are for a deal. Every third one is for the person.
            owner = (
                {"contact_id": deal["main_contact_id"]} if number % 3 == 1 else {"deal_id": deal["id"]}
            )
            if "deal_id" in owner:
                logged = max(logged, deal["created_at"].date() + timedelta(days=1))
            self.activities.append(
                _activity(
                    kind,
                    self._working_time(logged),
                    description=text,
                    follow_up_date=due,
                    **owner,
                )
            )

    def _make_past_activities(self) -> None:
        """Calls, emails and notes over the last six months, about 200 with the follow-ups."""
        six_months_ago = self._days_ago(180)
        for number in range(182):
            kind = self.random.choice(list(PAST_ACTIVITIES))
            if number % 5 < 3:
                deal = self.random.choice(self.deals)
                first = max(deal["created_at"].date() + timedelta(days=1), six_months_ago)
                last = self._days_ago(1)
                if deal["stage"] in CLOSED_STAGES:
                    last = min(last, deal["close_date"])
                owner = {"deal_id": deal["id"]}
            else:
                contact = self.random.choice(self.contacts)
                first, last = six_months_ago, self._days_ago(1)
                owner = {"contact_id": contact["id"]}
            if first > last:  # A deal that closed more than six months ago.
                first = last
            day = first + timedelta(days=self.random.randint(0, (last - first).days))
            follow_up = {}
            due = day + timedelta(days=self.random.randint(2, 10))
            if number % 6 == 0 and due < self.today:
                follow_up = {"follow_up_date": due, "follow_up_done": True}
            self.activities.append(
                _activity(
                    kind,
                    self._working_time(day),
                    description=self.random.choice(PAST_ACTIVITIES[kind]),
                    **owner,
                    **follow_up,
                )
            )


def _slug(name: str) -> str:
    return re.sub(r"[^a-z]", "", name.lower())


def _activity(kind: str, at: datetime, **values) -> dict:
    return {
        "kind": kind,
        "contact_id": None,
        "deal_id": None,
        "description": None,
        "happened_at": at,
        "follow_up_date": None,
        "follow_up_done": False,
        "from_stage": None,
        "to_stage": None,
        "created_at": at,
        "updated_at": at,
        **values,
    }


def fill_large(conn: Connection, count: int = 5_000) -> None:
    """Adds thousands of each record, for checking speed. Half of the deals are open."""
    random = Random(SEED)
    today = clock.today()
    at = datetime.combine(today - timedelta(days=200), time(9))
    stamps = {"created_at": at, "updated_at": at}
    industries = list(DEAL_NAMES)
    numbers = range(1, count + 1)

    conn.execute(
        insert(organizations),
        [
            {
                "id": n,
                "name": f"{random.choice(LAST_NAMES)} {random.choice(industries)} {n}",
                "website": f"www.company{n}.example",
                "industry": random.choice(industries),
                **stamps,
            }
            for n in numbers
        ],
    )
    conn.execute(
        insert(contacts),
        [
            {
                "id": n,
                "name": f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}",
                "email": f"person{n}@company{n}.example",
                "phone": f"+1 555 {n:04d}",
                "job_title": random.choice(JOB_TITLES),
                "organization_id": n,
                "status": random.choice(["lead", "lead", "qualified", "customer"]),
                **stamps,
            }
            for n in numbers
        ],
    )

    places = dict.fromkeys(USUAL_PROBABILITY, 0)
    rows = []
    for n in numbers:
        stage = random.choice(OPEN_STAGES if n % 2 else CLOSED_STAGES)
        days = random.randint(-20, 200) if stage in OPEN_STAGES else -random.randint(0, 360)
        rows.append(
            {
                "id": n,
                "name": f"{random.choice(DEAL_NAMES[random.choice(industries)])} {n}",
                "organization_id": n,
                "main_contact_id": n,
                "stage": stage,
                "value": random.randrange(2_000, 120_000, 100),
                "probability": USUAL_PROBABILITY[stage],
                "close_date": today + timedelta(days=days),
                "position": places[stage],
                **stamps,
            }
        )
        places[stage] += 1
    conn.execute(insert(deals), rows)

    conn.execute(
        insert(activities),
        [
            _activity(
                random.choice(["note", "call", "email"]),
                at + timedelta(minutes=53 * n),
                deal_id=n,
                description=random.choice(PAST_ACTIVITIES["call"]),
                follow_up_date=today + timedelta(days=random.randint(1, 60)) if n % 10 == 0 else None,
            )
            for n in numbers
        ],
    )
