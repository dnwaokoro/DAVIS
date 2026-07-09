"""Citation-specific endpoints"""
import json
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Citation
from app.schemas import CitationResponse
from app.schemas import SupportCheckResult

router = APIRouter(prefix="/api/citations", tags=["citations"])


@router.get("", response_model=List[CitationResponse])
async def list_citations(
    document_id: Optional[str] = Query(None, description="Filter by document ID"),
    status: Optional[str] = Query(None, description="Filter by status (verified, warning, error, unknown)"),
    db: Session = Depends(get_db),
):
    """List citations with optional filtering."""
    query = db.query(Citation)

    if document_id:
        query = query.filter(Citation.document_id == document_id)

    if status:
        query = query.filter(Citation.status == status)

    citations = query.order_by(Citation.id).all()
    return [_citation_to_response(c) for c in citations]


@router.get("/{citation_id}", response_model=CitationResponse)
async def get_citation(citation_id: str, db: Session = Depends(get_db)):
    """Get a specific citation."""
    citation = db.query(Citation).filter(Citation.id == citation_id).first()
    if not citation:
        raise HTTPException(status_code=404, detail="Citation not found")
    return _citation_to_response(citation)


@router.put("/{citation_id}/status", response_model=CitationResponse)
async def update_citation_status(
    citation_id: str,
    status: str = Query(..., description="New status: verified, warning, error, unknown"),
    db: Session = Depends(get_db),
):
    """Manually update a citation's status."""
    valid_statuses = {"verified", "warning", "error", "unknown"}
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

    citation = db.query(Citation).filter(Citation.id == citation_id).first()
    if not citation:
        raise HTTPException(status_code=404, detail="Citation not found")

    citation.status = status
    db.commit()
    db.refresh(citation)
    return _citation_to_response(citation)


def _citation_to_response(citation: Citation) -> CitationResponse:
    """Convert a Citation model to a CitationResponse."""
    support_check = None
    if citation.support_level:
        support_check = SupportCheckResult(
            support_level=citation.support_level,
            confidence=citation.support_confidence or 0,
            explanation=citation.support_explanation or "",
        )

    return CitationResponse(
        id=citation.id,
        raw_text=citation.raw_text,
        case_name=citation.case_name,
        reporter=citation.reporter,
        volume=citation.volume,
        page=citation.page,
        year=citation.year,
        court=citation.court,
        formatted=citation.formatted,
        formatting_issues=json.loads(citation.formatting_issues),
        confidence=citation.confidence,
        excerpt=citation.excerpt,
        argument_context=citation.argument_context,
        status=citation.status,
        support_level=citation.support_level,
        support_confidence=citation.support_confidence,
        support_explanation=citation.support_explanation,
        support_check=support_check,
    )
