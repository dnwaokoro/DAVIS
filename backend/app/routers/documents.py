"""Document upload and management router"""
import logging
import os
import json
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from fastapi.responses import Response as FastAPIResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Document, Citation
from app.schemas import (
    DocumentResponse,
    DocumentListResponse,
    AnalysisResponse,
    CitationResponse,
)
from app.services.document_processor import save_uploaded_file, process_uploaded_file
from app.services.citation_parser import extract_citations, extract_context_window
from app.services.bluebook_checker import (
    check_bluebook_formatting,
    assess_confidence,
    determine_status,
)
from app.services.support_checker import check_citation_support, build_citation_details
from app.services.case_verifier import verify_citations_exist, verify_document_text
from app.schemas import SupportCheckResult
from app.utils.export import generate_markdown_report, generate_json_report

router = APIRouter(prefix="/api/documents", tags=["documents"])

logger = logging.getLogger(__name__)


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload a legal document (PDF, DOCX, or TXT)."""
    # Validate file type
    allowed_types = {
        "application/pdf": "pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
        "text/plain": "txt",
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Supported: PDF, DOCX, TXT",
        )

    file_type = allowed_types[file.content_type]

    # Read file bytes
    file_bytes = await file.read()
    if len(file_bytes) > 50 * 1024 * 1024:  # 50MB limit
        raise HTTPException(status_code=400, detail="File too large (max 50MB)")

    # Save file
    storage_path, file_id = save_uploaded_file(file_bytes, file.filename or "document", file_type)

    # Extract text
    try:
        text_content = process_uploaded_file(storage_path, file_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process document: {str(e)}")

    # Create database record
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
    """List all uploaded documents."""
    documents = db.query(Document).order_by(Document.upload_date.desc()).all()
    return DocumentListResponse(
        documents=[_document_to_response(doc, db) for doc in documents]
    )


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: str, db: Session = Depends(get_db)):
    """Get a document with its citations."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return _document_to_response(document, db)


@router.post("/{document_id}/analyze", response_model=AnalysisResponse)
async def analyze_document(document_id: str, db: Session = Depends(get_db)):
    """Analyze citations in a document."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if not document.text_content:
        raise HTTPException(status_code=400, detail="No text content available for analysis")

    # Update status to processing
    document.status = "processing"
    db.commit()

    try:
        # Ensure new DB columns exist (one-time migration)
        try:
            from sqlalchemy import text
            db.execute(text("ALTER TABLE citations ADD COLUMN existence_status VARCHAR"))
        except Exception:
            pass  # Column already exists
        try:
            from sqlalchemy import text
            db.execute(text("ALTER TABLE citations ADD COLUMN existence_details TEXT"))
        except Exception:
            pass  # Column already exists

        # Extract citations
        parsed_citations = extract_citations(document.text_content)

        # Verify case existence via CourtListener (batched, before the loop)
        existence_results = await verify_citations_exist(parsed_citations)

        # Build set of known citation strings ("Vol Rep Page") so we can find
        # orphans — citations CourtListener found that our regex missed.
        known_citation_texts = {
            f"{c.volume} {c.reporter} {c.page}"
            for c in parsed_citations
            if c.reporter and c.volume and c.page
        }

        # Remove stale citations from previous (possibly failed) analyses
        db.query(Citation).filter(Citation.document_id == document_id).delete()

        # Process each citation
        citation_responses = []
        support_confidences = []
        for parsed, existence in zip(parsed_citations, existence_results):
            # Check formatting
            formatted, formatting_issues = check_bluebook_formatting(parsed)

            # Assess confidence
            confidence = assess_confidence(parsed, formatting_issues)

            # Determine status from formatting
            status = determine_status(parsed, formatting_issues, confidence)

            # --- Case existence override (anti-fabrication check) ---
            # CourtListener results override formatting-based status:
            #   not_found / invalid_reporter → error (case doesn't exist)
            #   ambiguous → warning (needs human review)
            #   verified → keep formatting-based status
            #   skipped → keep formatting-based status (statutes, rules)
            #   unable_to_verify → warning (API failure, not evidence of non-existence)
            if existence.status in ("not_found", "invalid_reporter"):
                status = "error"
                confidence = max(0, confidence - 30)
            elif existence.status == "ambiguous":
                if status == "verified":
                    status = "warning"
                confidence = max(0, confidence - 10)
            elif existence.status == "unable_to_verify":
                if status == "verified":
                    status = "warning"
                confidence = max(0, confidence - 10)

            # Build existence details for response (JSON-serializable cluster data)
            existence_details = None
            if existence.cluster is not None:
                cl = existence.cluster
                # volume/reporter/page are nested inside cluster["citations"][0], not at top level
                cite_data = cl.get("citations", [{}])[0] if cl.get("citations") else {}
                existence_details = {
                    "case_name": cl.get("case_name"),
                    "case_name_short": cl.get("case_name_short"),
                    "docket_number": cl.get("docket_id"),
                    "date_decision": cl.get("date_filed"),
                    "volume": cite_data.get("volume"),
                    "reporter": cite_data.get("reporter"),
                    "page": cite_data.get("page"),
                    "court": cl.get("court"),
                    "absolute_url": cl.get("absolute_url"),
                }

            # Extract context
            context = extract_context_window(document.text_content, parsed.raw_text)
            arg_context = context.get("argument_context", "") or ""

            # Check citation support via LLM
            citation_details = build_citation_details(parsed)
            support_result = await check_citation_support(
                argument_context=arg_context,
                citation_details=citation_details,
            )
            support_confidences.append(support_result["confidence"])

            # Create database record
            citation_id = f"cit_{document_id[:8]}_{len(citation_responses)}"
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
                support_level=support_result["support_level"],
                support_confidence=support_result["confidence"],
                support_explanation=support_result["explanation"],
                existence_status=existence.status,
                existence_details=json.dumps(existence_details) if existence_details else None,
            )
            db.add(citation)

            support_check = SupportCheckResult(
                support_level=support_result["support_level"],
                confidence=support_result["confidence"],
                explanation=support_result["explanation"],
            )

            citation_responses.append(CitationResponse(
                id=citation_id,
                raw_text=parsed.raw_text,
                case_name=parsed.case_name,
                reporter=parsed.reporter,
                volume=parsed.volume,
                page=parsed.page,
                year=parsed.year,
                court=parsed.court,
                formatted=formatted,
                formatting_issues=formatting_issues,
                confidence=confidence,
                excerpt=context.get("excerpt"),
                argument_context=context.get("argument_context"),
                status=status,
                support_level=support_result["support_level"],
                support_confidence=support_result["confidence"],
                support_explanation=support_result["explanation"],
                support_check=support_check,
                existence_status=existence.status,
                existence_details=existence_details,
            ))

        # --- Catch citation-shaped text the regex missed (anti-fabrication net) ---
        orphans = await verify_document_text(document.text_content, known_citation_texts)
        for orphan in orphans:
            orphan_status = "error"
            orphan_confidence = 30
            if orphan.status == "verified":
                orphan_status = "warning"  # real case our regex missed — flag for review
                orphan_confidence = 70
            elif orphan.status == "not_found":
                orphan_status = "error"
                orphan_confidence = 10
            elif orphan.status == "invalid_reporter":
                orphan_status = "error"
                orphan_confidence = 5
            elif orphan.status == "ambiguous":
                orphan_status = "warning"
                orphan_confidence = 50

            # Build existence details for orphan
            orphan_existence_details = None
            if orphan.cluster is not None:
                oc = orphan.cluster
                ocite = oc.get("citations", [{}])[0] if oc.get("citations") else {}
                orphan_existence_details = {
                    "case_name": oc.get("case_name"),
                    "volume": ocite.get("volume"),
                    "reporter": ocite.get("reporter"),
                    "page": ocite.get("page"),
                    "absolute_url": oc.get("absolute_url"),
                }

            orphan_citation_id = f"cit_orphan_{document_id[:8]}_{len(citation_responses)}"
            db.add(Citation(
                id=orphan_citation_id,
                document_id=document_id,
                raw_text=orphan.raw_text,
                case_name=orphan.case_name,
                reporter=None,
                volume=None,
                page=None,
                year=None,
                court=None,
                formatted=orphan.raw_text,
                formatting_issues=json.dumps([
                    "citation not matched by local parser — found by CourtListener Eyecite"
                ]),
                confidence=orphan_confidence,
                excerpt=orphan.raw_text[:500] if orphan.raw_text else None,
                argument_context=None,
                status=orphan_status,
                support_level=None,
                support_confidence=None,
                support_explanation=None,
                existence_status=orphan.status,
                existence_details=json.dumps(orphan_existence_details) if orphan_existence_details else None,
            ))

            citation_responses.append(CitationResponse(
                id=orphan_citation_id,
                raw_text=orphan.raw_text,
                case_name=orphan.case_name,
                reporter=None,
                volume=None,
                page=None,
                year=None,
                court=None,
                formatted=orphan.raw_text,
                formatting_issues=[
                    "citation not matched by local parser — found by CourtListener Eyecite"
                ],
                confidence=orphan_confidence,
                excerpt=orphan.raw_text[:500] if orphan.raw_text else None,
                argument_context=None,
                status=orphan_status,
                support_level=None,
                support_confidence=None,
                support_explanation=None,
                support_check=None,
                existence_status=orphan.status,
                existence_details=orphan_existence_details,
            ))

        # Update document status
        document.status = "complete"
        db.commit()

        # Calculate stats
        verified = sum(1 for c in citation_responses if c.status == "verified")
        warnings = sum(1 for c in citation_responses if c.status == "warning")
        errors = sum(1 for c in citation_responses if c.status == "error")

        # Validity score: average of formatting confidence across all citations
        validity_score = int(sum(c.confidence for c in citation_responses) / len(citation_responses)) if citation_responses else 0

        # Support score: average of LLM support confidence
        support_score = int(sum(support_confidences) / len(support_confidences)) if support_confidences else 0

        # Overall score: 50% validity + 50% support
        overall_score = int((validity_score + support_score) / 2)

        # Supported / unsupported counts
        supported_citations = sum(1 for c in citation_responses if c.support_level == "supported")
        unsupported_citations = sum(
            1 for c in citation_responses
            if c.support_level in ("weak", "misleading")
        )

        return AnalysisResponse(
            document_id=document_id,
            total_citations=len(citation_responses),
            verified=verified,
            warnings=warnings,
            errors=errors,
            validity_score=validity_score,
            support_score=support_score,
            overall_score=overall_score,
            supported_citations=supported_citations,
            unsupported_citations=unsupported_citations,
            citations=citation_responses,
        )

    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        logger.error("Document analysis failed for %s:\n%s", document_id, tb)
        try:
            document.status = "error"
            db.commit()
        except Exception:
            try:
                db.rollback()
            except Exception:
                pass
        raise HTTPException(status_code=500, detail="Analysis failed. Please try again or contact support.")


@router.delete("/{document_id}")
async def delete_document(document_id: str, db: Session = Depends(get_db)):
    """Delete a document and its citations."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # Delete associated citations
    db.query(Citation).filter(Citation.document_id == document_id).delete()

    # Delete file from disk
    if os.path.exists(document.storage_path):
        os.remove(document.storage_path)

    db.delete(document)
    db.commit()
    return {"message": "Document deleted successfully"}


@router.get("/{document_id}/export")
async def export_report(
    document_id: str,
    format: str = Query("markdown", description="Export format: markdown or json"),
    db: Session = Depends(get_db),
):
    """Export citation analysis as a report (Markdown or JSON)."""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if document.status != "complete":
        raise HTTPException(status_code=400, detail="Document has not been analyzed yet")

    # Build analysis response
    doc_response = _document_to_response(document, db)
    if not doc_response.citations:
        raise HTTPException(status_code=400, detail="No citations found in document")

    verified = sum(1 for c in doc_response.citations if c.status == "verified")
    warnings = sum(1 for c in doc_response.citations if c.status == "warning")
    errors = sum(1 for c in doc_response.citations if c.status == "error")

    # Validity score: average formatting confidence
    validity_score = int(sum(c.confidence for c in doc_response.citations) / len(doc_response.citations)) if doc_response.citations else 0

    # Support score: average LLM support confidence (exclude None)
    support_confs = [c.support_confidence for c in doc_response.citations if c.support_confidence is not None]
    support_score = int(sum(support_confs) / len(support_confs)) if support_confs else 0

    # Overall: 50/50 blend
    overall_score = int((validity_score + support_score) / 2)

    # Supported/unsupported counts
    supported_citations = sum(1 for c in doc_response.citations if c.support_level == "supported")
    unsupported_citations = sum(
        1 for c in doc_response.citations
        if c.support_level in ("weak", "misleading")
    )

    analysis = AnalysisResponse(
        document_id=document_id,
        total_citations=len(doc_response.citations),
        verified=verified,
        warnings=warnings,
        errors=errors,
        validity_score=validity_score,
        support_score=support_score,
        overall_score=overall_score,
        supported_citations=supported_citations,
        unsupported_citations=unsupported_citations,
        citations=doc_response.citations,
    )

    if format == "json":
        content = generate_json_report(analysis, document.name)
        media_type = "application/json"
        filename = f"{document.name.rsplit('.', 1)[0]}_report.json"
    else:
        content = generate_markdown_report(analysis, document.name)
        media_type = "text/markdown"
        filename = f"{document.name.rsplit('.', 1)[0]}_report.md"

    return FastAPIResponse(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


def _document_to_response(document: Document, db: Session) -> DocumentResponse:
    """Convert a Document model to a DocumentResponse."""
    citations = (
        db.query(Citation)
        .filter(Citation.document_id == document.id)
        .order_by(Citation.id)
        .all()
    )

    citation_responses = []
    for cit in citations:
        support_check = None
        if cit.support_level:
            support_check = SupportCheckResult(
                support_level=cit.support_level,
                confidence=cit.support_confidence or 0,
                explanation=cit.support_explanation or "",
            )

        citation_responses.append(CitationResponse(
            id=cit.id,
            raw_text=cit.raw_text,
            case_name=cit.case_name,
            reporter=cit.reporter,
            volume=cit.volume,
            page=cit.page,
            year=cit.year,
            court=cit.court,
            formatted=cit.formatted,
            formatting_issues=json.loads(cit.formatting_issues),
            confidence=cit.confidence,
            excerpt=cit.excerpt,
            argument_context=cit.argument_context,
            status=cit.status,
            support_level=cit.support_level,
            support_confidence=cit.support_confidence,
            support_explanation=cit.support_explanation,
            support_check=support_check,
            existence_status=cit.existence_status,
            existence_details=json.loads(cit.existence_details) if cit.existence_details else None,
        ))

    return DocumentResponse(
        id=document.id,
        name=document.name,
        size=document.size,
        type=document.file_type,
        upload_date=document.upload_date,
        status=document.status,
        citations=citation_responses if citation_responses else None,
    )
