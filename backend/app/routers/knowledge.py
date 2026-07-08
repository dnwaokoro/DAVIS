"""Knowledge base router"""
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import KnowledgeEntry
from app.schemas import (
    KnowledgeEntryResponse,
    KnowledgeEntryCreate,
    KnowledgeEntryUpdate,
)

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])


@router.get("", response_model=List[KnowledgeEntryResponse])
async def list_knowledge(
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """List knowledge base entries with optional filtering."""
    query = db.query(KnowledgeEntry)

    if category:
        query = query.filter(KnowledgeEntry.category == category)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (KnowledgeEntry.title.ilike(search_term)) |
            (KnowledgeEntry.content.ilike(search_term))
        )

    # Pinned entries first, then by last_updated
    entries = query.order_by(
        KnowledgeEntry.is_pinned.desc(),
        KnowledgeEntry.last_updated.desc()
    ).all()

    return entries


@router.get("/{entry_id}", response_model=KnowledgeEntryResponse)
async def get_knowledge(entry_id: str, db: Session = Depends(get_db)):
    """Get a specific knowledge entry."""
    entry = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")
    return entry


@router.post("", response_model=KnowledgeEntryResponse)
async def create_knowledge(
    entry: KnowledgeEntryCreate,
    db: Session = Depends(get_db),
):
    """Create a new knowledge base entry."""
    entry_id = f"kb_{entry.title[:30].replace(' ', '_')}"
    db_entry = KnowledgeEntry(
        id=entry_id,
        title=entry.title,
        category=entry.category,
        content=entry.content,
        last_updated=datetime.now(timezone.utc),
        is_pinned=entry.is_pinned or False,
    )
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    return db_entry


@router.put("/{entry_id}", response_model=KnowledgeEntryResponse)
async def update_knowledge(
    entry_id: str,
    entry_update: KnowledgeEntryUpdate,
    db: Session = Depends(get_db),
):
    """Update a knowledge base entry."""
    entry = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")

    update_data = entry_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(entry, field, value)

    entry.last_updated = datetime.now(timezone.utc)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}")
async def delete_knowledge(entry_id: str, db: Session = Depends(get_db)):
    """Delete a knowledge base entry."""
    entry = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")

    db.delete(entry)
    db.commit()
    return {"message": "Knowledge entry deleted successfully"}
