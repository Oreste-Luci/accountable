"""The reset command: replaces everything in the database with the sample data.

It empties the tables and never deletes the file, so it works while the app is running.
"""

import argparse
import os
import sys

from backend.app.sales import sample_data
from backend.app.sales.tables import metadata
from backend.app.shared import database

QUESTION = "This replaces all your data with the sample data. Continue? (y/N) "
LARGE_DATABASE = "data/large.db"


def confirmed() -> bool:
    try:
        return input(QUESTION).strip().lower() in ("y", "yes")
    except EOFError:
        return False


def replace_data(fill=sample_data.fill) -> None:
    with database.writing() as conn:
        metadata.create_all(conn)
        sample_data.empty(conn)
        fill(conn)


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="npm run seed --")
    parser.add_argument("--yes", action="store_true", help="don't ask first")
    parser.add_argument(
        "--only-test-database", action="store_true", help="refuse to touch any other database"
    )
    parser.add_argument(
        "--large",
        action="store_true",
        help=f"fill {LARGE_DATABASE} with 5,000 of each record instead, for checking speed",
    )
    options = parser.parse_args(arguments)

    if options.large:
        os.environ["ACCOUNTABLE_DB"] = LARGE_DATABASE
        replace_data(sample_data.fill_large)
        print(f"{LARGE_DATABASE} now has 5,000 of each record. Your own data wasn't touched.")
        return 0

    if options.only_test_database and not database.is_test_database():
        print("This isn't a test database, so nothing was changed.", file=sys.stderr)
        return 1
    if not options.yes and not confirmed():
        print("Nothing was changed.")
        return 0
    replace_data()
    print("The sample data is back. If Accountable is open, refresh the page to see it.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
