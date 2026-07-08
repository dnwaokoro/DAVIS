"""Seed script to populate the knowledge base with initial entries."""
from datetime import datetime, timezone

from app.database import engine, SessionLocal, Base
from app.models import KnowledgeEntry

# Create tables
Base.metadata.create_all(bind=engine)

# Seed knowledge entries
seed_entries = [
    {
        "id": "kb_bluebook_basic_components",
        "title": "Bluebook Rule 10: Basic Citation Components",
        "category": "bluebook",
        "content": "A basic citation consists of four components: (1) the case name, (2) the volume number, (3) the reporter abbreviation, (4) the page number, and (5) the year in parentheses. Example: Roe v. Wade, 410 U.S. 113 (1973). Always check that the case name is properly abbreviated per Bluebook Table T1.",
        "last_updated": datetime(2024, 3, 15, tzinfo=timezone.utc),
        "is_pinned": True,
    },
    {
        "id": "kb_pin_citing",
        "title": "Pin Citing to Specific Pages",
        "category": "formatting",
        "content": "When a particular point is supported by a specific page of a case, use a pinpoint citation. Add \"at\" followed by the page number after the primary citation: Brown v. Bd. of Educ., 347 U.S. 483, 495 (1954). For multiple pages, use \"at 495-96\". Avoid pin citations that span more than 5 pages.",
        "last_updated": datetime(2024, 2, 20, tzinfo=timezone.utc),
        "is_pinned": True,
    },
    {
        "id": "kb_signal_words",
        "title": "Using Signal Words: See, See Also, Cf.",
        "category": "bluebook",
        "content": "Signal words indicate the relationship between your proposition and the authority. \"See\" means the authority clearly supports the proposition. \"See also\" indicates support but is less direct. \"Cf.\" (compare) suggests the authority supports a different proposition that is analogous enough to be useful. Use \"But see\" when the authority contradicts your proposition.",
        "last_updated": datetime(2024, 3, 1, tzinfo=timezone.utc),
        "is_pinned": False,
    },
    {
        "id": "kb_case_name_abbreviations",
        "title": "Case Name Abbreviations (Table T1)",
        "category": "formatting",
        "content": "Common abbreviations: \"Association\" → \"Ass'n\", \"Company\" → \"Co.\", \"Commission\" → \"Comm'n\", \"Corporation\" → \"Corp.\", \"Educational\" → \"Educ.\", \"Board\" → \"Bd.\", \"University\" → \"Univ.\", \"v.\" remains unabbreviated in all citations. Always consult Bluebook Table T1 for the complete list.",
        "last_updated": datetime(2024, 1, 10, tzinfo=timezone.utc),
        "is_pinned": False,
    },
    {
        "id": "kb_federal_rules",
        "title": "Citing Federal Rules of Civil Procedure",
        "category": "procedure",
        "content": "Federal Rules of Civil Procedure are cited as: Fed. R. Civ. P. 12(b)(6). Always use the abbreviated form \"Fed. R. Civ. P.\" Never use \"F.R.Civ.P.\" or \"Federal Rules of Civil Procedure\" in the citation itself. Include the specific rule and subdivision.",
        "last_updated": datetime(2024, 2, 28, tzinfo=timezone.utc),
        "is_pinned": False,
    },
    {
        "id": "kb_shepardizing",
        "title": "Shepardizing and citator checks",
        "category": "general",
        "content": "Always verify that cited cases are still good law. Use Shepard's Citations (Lexis) or KeyCite (Westlaw) to check for subsequent history. Look for: overruling, reversing, modifying, or negative treatment. A case marked as \"overruled\" should generally not be cited as binding authority.",
        "last_updated": datetime(2024, 3, 10, tzinfo=timezone.utc),
        "is_pinned": False,
    },
]

# Insert seed data
db = SessionLocal()
try:
    for entry in seed_entries:
        existing = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry["id"]).first()
        if not existing:
            db.add(KnowledgeEntry(**entry))
    db.commit()
    print(f"✓ Seeded {len(seed_entries)} knowledge entries")
except Exception as e:
    db.rollback()
    print(f"✗ Failed to seed: {e}")
finally:
    db.close()
