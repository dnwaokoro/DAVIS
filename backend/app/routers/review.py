"""Human disposition routes for Review Candidates."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ReviewCandidate
from app.schemas import ReviewCandidateResponse, ReviewCandidateUpdate

router = APIRouter(prefix="/api/review-candidates", tags=["review candidates"])
ALLOWED_STATUSES = {"pending", "accepted", "dismissed", "team_review"}


@router.patch("/{candidate_id}", response_model=ReviewCandidateResponse)
async def update_review_candidate(
    candidate_id: str,
    update: ReviewCandidateUpdate,
    db: Session = Depends(get_db),
):
    candidate = db.query(ReviewCandidate).filter(ReviewCandidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Review Candidate not found")
    if update.status is not None:
        if update.status not in ALLOWED_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid reviewer action")
        candidate.status = update.status
    if update.reviewer_note is not None:
        candidate.reviewer_note = update.reviewer_note.strip() or None
    db.commit()
    db.refresh(candidate)
    return ReviewCandidateResponse.model_validate(candidate)
