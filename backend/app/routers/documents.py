"""Document upload and evidence-backed review routes."""

import json
import logging
import os
from typing import List, Optional
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import Response as FastAPIResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Citation, Document, ReviewCandidate
from app.schemas import (
    AnalysisResponse,
    CitationResponse,
    DocumentListResponse,
    DocumentResponse,
    MissingCitationFlag,
    ReviewCandidateResponse,
)
from app.services.authority_retriever import (
    best_evidence_sentence,
    quote_appears_in_authority,
    retrieve_authority,
)
from app.services.bluebook_checker import assess_confidence, check_bluebook_formatting, determine_status
from app.services.case_verifier import verify_citations_exist
from app.services.citation_parser import extract_citations, extract_context_window
from app.services.document_processor import process_uploaded_file, save_uploaded_file
from app.services.document_structure import extract_document_structure, quotations_in_context
from app.services.missing_citation_detector import detect_missing_citations
from app.services.support_checker import ALLOWED_CATEGORIES, build_citation_details, generate_review_candidate
from app.utils.export import generate_json_report, generate_markdown_report

router = APIRouter(prefix="/api/documents", tags=["documents"])
logger = logging.getLogger(__name__)


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    document_is_public_or_redacted: bool = Form(False),
    db: Session = Depends(get_db),
):
    """Upload a brief, motion, memorandum, article, or opinion draft."""
    if not document_is_public_or_redacted:
        raise HTTPException(
            status_code=400,
            detail=(
                "This research prototype accepts only public, synthetic, or adequately redacted "
                "documents without confidential or privileged client information."
            ),
        )
    allowed_types = {
        "application/pdf": "pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
        "text/plain": "txt",
    }
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Supported document types are PDF, DOCX, and TXT.")

    file_bytes = await file.read()
    if len(file_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (maximum 50 MB).")

    file_type = allowed_types[file.content_type]
    storage_path, file_id = save_uploaded_file(file_bytes, file.filename or "document", file_type)
    try:
        text_content = process_uploaded_file(storage_path, file_type)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to read this document: {exc}") from exc

    document = Document(
        id=file_id,
        name=file.filename or "document",
        size=len(file_bytes),
        file_type=file_type,
        storage_path=storage_path,
        upload_date=datetime.now(timezone.utc),
        status="uploaded",
        text_content=text_content,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return _document_to_response(document, db)


@router.get("", response_model=DocumentListResponse)
async def list_documents(db: Session = Depends(get_db)):
    documents = db.query(Document).order_by(Document.upload_date.desc()).all()
    return DocumentListResponse(documents=[_document_to_response(document, db) for document in documents])


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: str, db: Session = Depends(get_db)):
    return _document_to_response(_get_document(document_id, db), db)


@router.get("/{document_id}/review", response_model=AnalysisResponse)
async def get_review(document_id: str, db: Session = Depends(get_db)):
    return _build_analysis(_get_document(document_id, db), db)


@router.post("/{document_id}/analyze", response_model=AnalysisResponse)
async def analyze_document(document_id: str, db: Session = Depends(get_db)):
    """Run Cite.ly extraction, authority retrieval, and evidence-constrained review."""
    document = _get_document(document_id, db)
    if not document.text_content:
        raise HTTPException(status_code=400, detail="No text content is available for review.")

    document.status = "processing"
    db.commit()

    try:
        parsed_citations = extract_citations(document.text_content)
        existence_results = await verify_citations_exist(parsed_citations)

        db.query(ReviewCandidate).filter(ReviewCandidate.document_id == document_id).delete()
        db.query(Citation).filter(Citation.document_id == document_id).delete()
        db.flush()

        for index, (parsed, existence) in enumerate(zip(parsed_citations, existence_results)):
            formatted, formatting_issues = check_bluebook_formatting(parsed)
            confidence = assess_confidence(parsed, formatting_issues)
            status = determine_status(parsed, formatting_issues, confidence)
            context = extract_context_window(
                document.text_content,
                parsed.raw_text,
                citation_start=parsed.source_start,
            )
            citation_id = f"cit_{document_id[:8]}_{index}"

            authority = await retrieve_authority(existence.cluster) if existence.cluster else None
            details = _existence_details(existence.cluster, authority is not None)
            citation = Citation(
                id=citation_id,
                document_id=document_id,
                raw_text=parsed.raw_text,
                case_name=parsed.case_name,
                reporter=parsed.reporter,
                volume=parsed.volume,
                page=parsed.page,
                year=parsed.year,
                court=parsed.court,
                formatted=formatted,
                formatting_issues=json.dumps(formatting_issues),
                confidence=confidence,
                excerpt=context.get("excerpt"),
                argument_context=context.get("argument_context"),
                status=status,
                support_level=None,
                support_confidence=None,
                support_explanation=None,
                existence_status=existence.status,
                existence_details=json.dumps(details) if details else None,
            )
            db.add(citation)
            db.flush()

            if not authority:
                continue

            document_text = context.get("argument_context") or context.get("excerpt") or parsed.raw_text
            candidate_data = _quotation_candidate(document_text, authority.text)
            if candidate_data is None:
                candidate_data = await generate_review_candidate(
                    document_text=document_text,
                    citation_details=build_citation_details(parsed),
                    authority_text=authority.text,
                )

            # Reject any generated evidence that cannot be found in the retrieved opinion.
            if candidate_data and quote_appears_in_authority(candidate_data["supporting_quote"], authority.text):
                db.add(ReviewCandidate(
                    id=f"rc_{uuid.uuid4().hex}",
                    document_id=document_id,
                    citation_id=citation_id,
                    category=candidate_data["category"],
                    document_text=document_text.strip()[:3000],
                    concern=candidate_data["concern"],
                    explanation=candidate_data["explanation"],
                    supporting_quote=candidate_data["supporting_quote"],
                    authority_name=authority.name,
                    source_url=authority.source_url,
                    source_page=str(parsed.pin_cite) if parsed.pin_cite else None,
                    source_paragraph=None,
                    confidence=candidate_data["confidence"],
                    suggested_action=candidate_data["suggested_action"],
                    status="pending",
                ))

        missing_citation_flags = None
        try:
            detected = await detect_missing_citations(
                document_text=document.text_content,
                citation_raw_texts=[c.raw_text for c in parsed_citations],
                max_checks=8,
            )
            missing_citation_flags = [
                MissingCitationFlag(text=d.text, char_start=d.char_start, reason=d.reason)
                for d in detected
            ]
        except Exception:
            logger.warning("Missing-citation detection failed for %s", document_id, exc_info=True)

        document.status = "complete"
        db.commit()
        return _build_analysis(document, db, missing_citations=missing_citation_flags)
    except Exception:
        logger.exception("Document review failed for %s", document_id)
        db.rollback()
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = "error"
            db.commit()
        raise HTTPException(status_code=500, detail="Review failed. Please try again or contact support.")


@router.delete("/{document_id}")
async def delete_document(document_id: str, db: Session = Depends(get_db)):
    document = _get_document(document_id, db)
    db.query(ReviewCandidate).filter(ReviewCandidate.document_id == document_id).delete()
    db.query(Citation).filter(Citation.document_id == document_id).delete()
    if os.path.exists(document.storage_path):
        os.remove(document.storage_path)
    db.delete(document)
    db.commit()
    return {"message": "Document deleted successfully"}


@router.get("/{document_id}/export")
async def export_report(
    document_id: str,
    format: str = Query("markdown", pattern="^(markdown|json)$"),
    db: Session = Depends(get_db),
):
    document = _get_document(document_id, db)
    if document.status != "complete":
        raise HTTPException(status_code=400, detail="This document has not completed review.")
    analysis = _build_analysis(document, db)
    if format == "json":
        content, media_type, extension = generate_json_report(analysis, document.name), "application/json", "json"
    else:
        content, media_type, extension = generate_markdown_report(analysis, document.name), "text/markdown", "md"
    base_name = document.name.rsplit(".", 1)[0]
    return FastAPIResponse(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{base_name}_review.{extension}"'},
    )


def _quotation_candidate(document_text: str, authority_text: str):
    for quotation in quotations_in_context(document_text):
        if not quote_appears_in_authority(quotation, authority_text):
            evidence = best_evidence_sentence(authority_text, quotation)
            return {
                "category": "Quotation Verification",
                "concern": "This quotation may not appear verbatim in the retrieved authority.",
                "explanation": "Cite.ly could not locate the document's quoted language in the retrieved opinion text and found a related passage for comparison.",
                "supporting_quote": evidence,
                "confidence": 82,
                "suggested_action": "Compare the quotation with the full opinion and confirm the pinpoint reference before relying on it.",
            }
    return None


def _get_document(document_id: str, db: Session) -> Document:
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


def _existence_details(cluster: dict | None, authority_retrieved: bool) -> dict | None:
    if not cluster:
        return None
    citation = (cluster.get("citations") or [{}])[0]
    return {
        "case_name": cluster.get("case_name"),
        "case_name_short": cluster.get("case_name_short"),
        "docket_number": cluster.get("docket_id"),
        "date_decision": cluster.get("date_filed"),
        "volume": citation.get("volume"),
        "reporter": citation.get("reporter"),
        "page": citation.get("page"),
        "court": cluster.get("court"),
        "absolute_url": cluster.get("absolute_url"),
        "authority_retrieved": authority_retrieved,
    }


def _citation_response(citation: Citation) -> CitationResponse:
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
        formatting_issues=json.loads(citation.formatting_issues or "[]"),
        confidence=citation.confidence,
        excerpt=citation.excerpt,
        argument_context=citation.argument_context,
        status=citation.status,
        support_level=citation.support_level,
        support_confidence=citation.support_confidence,
        support_explanation=citation.support_explanation,
        existence_status=citation.existence_status,
        existence_details=json.loads(citation.existence_details) if citation.existence_details else None,
    )


def _document_to_response(document: Document, db: Session) -> DocumentResponse:
    citations = db.query(Citation).filter(Citation.document_id == document.id).order_by(Citation.id).all()
    return DocumentResponse(
        id=document.id,
        name=document.name,
        size=document.size,
        type=document.file_type,
        upload_date=document.upload_date,
        status=document.status,
        citations=[_citation_response(citation) for citation in citations] or None,
    )


def _build_analysis(
    document: Document,
    db: Session,
    missing_citations: Optional[List[MissingCitationFlag]] = None,
) -> AnalysisResponse:
    citations = db.query(Citation).filter(Citation.document_id == document.id).order_by(Citation.id).all()
    candidates = (
        db.query(ReviewCandidate)
        .filter(
            ReviewCandidate.document_id == document.id,
            ReviewCandidate.category.in_(sorted(ALLOWED_CATEGORIES)),
        )
        .order_by(ReviewCandidate.confidence.desc())
        .all()
    )
    authority_count = sum(
        1
        for citation in citations
        if citation.existence_details and json.loads(citation.existence_details).get("authority_retrieved")
    )
    category_counts: dict[str, int] = {}
    candidate_status_counts = {
        "pending": 0,
        "accepted": 0,
        "dismissed": 0,
        "team_review": 0,
    }
    for candidate in candidates:
        category_counts[candidate.category] = category_counts.get(candidate.category, 0) + 1
        if candidate.status in candidate_status_counts:
            candidate_status_counts[candidate.status] += 1

    case_citation_count = sum(
        1 for citation in citations if citation.reporter and citation.volume and citation.page
    )
    coverage = authority_count / case_citation_count if case_citation_count else 0
    coverage_percent = round(coverage * 100)
    if coverage >= 0.9 and settings.LLM_API_KEY.strip():
        review_confidence = "High"
    elif coverage >= 0.5 and settings.LLM_API_KEY.strip():
        review_confidence = "Medium"
    elif authority_count:
        review_confidence = "Limited"
    else:
        review_confidence = "Not available"

    if not case_citation_count:
        authority_status = "No supported published-case citations were detected. Document extraction is complete, but no authority comparison was run."
    elif not settings.COURTLISTENER_API_TOKEN.strip():
        authority_status = f"Evidence coverage: 0 of {case_citation_count} supported case authorities. Add a CourtListener token to retrieve opinion text."
    elif not authority_count:
        authority_status = f"Evidence coverage: 0 of {case_citation_count} supported case authorities. No source text was retrieved, so no evidence-based suggestions were generated."
    elif not settings.LLM_API_KEY.strip():
        authority_status = f"Evidence coverage: {authority_count} of {case_citation_count} supported case authorities. Quotation verification ran; add an LLM key for citation-support and parenthetical comparisons."
    else:
        authority_status = f"Evidence-backed review completed for {authority_count} of {case_citation_count} supported case authorities ({coverage_percent}% coverage)."

    return AnalysisResponse(
        document_id=document.id,
        document_name=document.name,
        review_confidence=review_confidence,
        citations_reviewed=len(citations),
        case_authorities_detected=case_citation_count,
        authorities_retrieved=authority_count,
        authority_coverage_percent=coverage_percent,
        review_candidates=len(candidates),
        category_counts=category_counts,
        candidate_status_counts=candidate_status_counts,
        extraction_summary=extract_document_structure(document.text_content or "", len(citations)),
        authority_review_status=authority_status,
        scope_notice=(
            "Research prototype scope: published case authorities; Citation Support, "
            "Parenthetical Accuracy, and Quotation Verification only."
        ),
        candidates=[ReviewCandidateResponse.model_validate(candidate) for candidate in candidates],
        missing_citations=missing_citations,
        citations=[_citation_response(citation) for citation in citations],
    )
