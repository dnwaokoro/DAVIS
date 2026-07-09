"""Migration: add support-check columns to the citations table.

Run once after updating to this version:
    python migrate_support_columns.py

Safe to re-run — it checks whether each column already exists before ALTERing.
"""
from sqlalchemy import inspect, text

from app.database import engine, Base
from app.models import Citation  # ensures the model is registered with Base


def migrate():
    with engine.connect() as conn:
        inspector = inspect(engine)
        columns = {col["name"] for col in inspector.get_columns("citations")}

        new_columns = [
            ("support_level", "String"),
            ("support_confidence", "Integer"),
            ("support_explanation", "Text"),
        ]

        added = []
        for col_name, col_type in new_columns:
            if col_name not in columns:
                conn.execute(
                    text(f"ALTER TABLE citations ADD COLUMN {col_name} {col_type}")
                )
                added.append(col_name)
                print(f"  + Added column: {col_name}")
            else:
                print(f"  ~ Column already exists: {col_name}")

        if added:
            conn.commit()
            print(f"\nMigration complete — added {len(added)} column(s).")
        else:
            print("\nAll columns already present — nothing to do.")


if __name__ == "__main__":
    print("Migrating citations table...\n")
    migrate()
