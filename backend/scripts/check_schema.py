"""Print the schema created by the Alembic migrations and compare it with the models.

Usage (from the `backend/` directory):

    python scripts/check_schema.py                 # uses DATABASE_URL or a temp SQLite file
    python scripts/check_schema.py sqlite:///./check.db

Exits with code 1 when a table defined in `app/models` is missing from the database.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import create_engine, inspect  # noqa: E402

from app.db.base import Base  # noqa: E402
import app.models  # noqa: F401,E402  (import registers every model on Base.metadata)


def main() -> int:
    url = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("DATABASE_URL", "")
    if not url:
        url = "sqlite:///./_schema_check.db"

    engine = create_engine(url)
    inspector = inspect(engine)
    db_tables = set(inspector.get_table_names())
    model_tables = set(Base.metadata.tables)

    print(f"database: {url}")
    print(f"tables in database ({len(db_tables)}):")
    for name in sorted(db_tables):
        print(f"  - {name}")

    missing = sorted(model_tables - db_tables)
    print(f"tables declared in models ({len(model_tables)}): {', '.join(sorted(model_tables))}")

    if missing:
        print(f"\nMISSING in database: {', '.join(missing)}")
        print("Run `alembic upgrade head` to create them.")
        return 1

    print("\nOK — every model table exists in the database.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
