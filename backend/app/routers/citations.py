"""Citation-specific endpoints"""
import json
import logging
from typing import List, Optional, Union

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import httpx

from app.database import get_db
from app.models import Citation
from app.schemas import CitationResponse, CitationQuestion, CitationAnswer
from app.schemas import SupportCheckResult
from app.config import settings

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


logger = logging.getLogger(__name__)

CITATION_QA_PROMPT = """You are a legal research assistant. Answer the user's question about the cited case below.

Use ONLY the provided context to answer. If the question cannot be answered from the given material, say so explicitly rather than speculating.

CASE EXCERPT:
{case_excerpt}

ARGUMENT CONTEXT (how the citation is used in the document):
{argument_context}

PRIOR SUPPORT ANALYSIS:
{support_explanation}

USER QUESTION:
{question}

Return ONLY a JSON object with a single key called "answer". The value should be your plain-language response, 1-3 paragraphs.

Be honest about what can and cannot be determined from the excerpt above.
Do not include any other text outside the JSON object.
"""


@router.post("/{citation_id}/ask", response_model=CitationAnswer)
async def ask_about_citation(
    citation_id: str,
    question: CitationQuestion,
    db: Session = Depends(get_db),
) -> Union[CitationAnswer, dict]:
    """Ask a question about a specific citation. The LLM answers using only
    the stored case excerpt, citing paragraph, and prior support analysis."""
    citation = db.query(Citation).filter(Citation.id == citation_id).first()
    if not citation:
        raise HTTPException(status_code=404, detail="Citation not found")

    # Build context from stored citation data
    case_excerpt = citation.excerpt or "(No case excerpt available.)"
    argument_context = citation.argument_context or "(No argument context available.)"
    support_explanation = citation.support_explanation or "(No prior support analysis available.)"

    prompt = CITATION_QA_PROMPT.format(
        case_excerpt=case_excerpt,
        argument_context=argument_context,
        support_explanation=support_explanation,
        question=question.question,
    )

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{settings.LLM_API_BASE}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.LLM_MODEL,
                    "messages": [
                        {"role": "system", "content": "You are a precise legal research assistant. You always return valid JSON."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 1200,
                },
            )
            response.raise_for_status()
            result = response.json()
    except httpx.TimeoutException:
        logger.error("LLM request timed out for citation ask")
        raise HTTPException(status_code=502, detail="The LLM service timed out; try again.")
    except httpx.HTTPStatusError as e:
        logger.error("LLM HTTP error on citation ask: %s — %s", e.response.status_code, e.response.text)
        raise HTTPException(status_code=502, detail=f"LLM service error: {e.response.status_code}")
    except Exception as e:
        logger.error("LLM request failed on citation ask: %s", e)
        raise HTTPException(status_code=502, detail="Failed to get an answer from the LLM service.")

    # Parse the LLM response — same pattern as support_checker.py
    raw = None
    try:
        raw = result["choices"][0]["message"]["content"]
        logger.info("LLM raw response (citation ask): %r", raw)
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1]
            cleaned = cleaned.rsplit("```", 1)[0]
        cleaned = cleaned.strip()
        brace_start = cleaned.rfind("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1:
            cleaned = cleaned[brace_start:brace_end + 1]
        logger.info("LLM cleaned response (citation ask): %r", cleaned)
        parsed = json.loads(cleaned)
        answer = parsed.get("answer", "").strip()
        if not answer:
            raise ValueError("Empty answer field in LLM response")
        return CitationAnswer(answer=answer, citation_id=citation_id)
    except (KeyError, json.JSONDecodeError, ValueError) as e:
        logger.error("Failed to parse LLM response (citation ask): %s — raw: %r", e, raw)
        raise HTTPException(status_code=502, detail="The LLM returned an unparseable response; try again.")
