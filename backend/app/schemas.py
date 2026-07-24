"""Pydantic schemas for request/response validation"""

from pydantic import BaseModel
from typing import Dict, Optional, List
from datetime import datetime


# Support check schema
class SupportCheckResult(BaseModel):
    """Result from the LLM-based citation support check."""
    support_level: str  # supported, weak, misleading
    confidence: int  # 0-100
    explanation: str  # plain-language reason

    class Config:
        from_attributes = True


# Citation schemas
class CitationResponse(BaseModel):
    id: str
    raw_text: str
    case_name: str
    reporter: Optional[str] = None
    volume: Optional[int] = None
    page: Optional[int] = None
    year: Optional[int] = None
    court: Optional[str] = None
    formatted: str
    formatting_issues: List[str] = []
    confidence: int
    excerpt: Optional[str] = None
    argument_context: Optional[str] = None
    status: str  # verified, warning, error, unknown
    support_level: Optional[str] = None  # supported, weak, misleading
    support_confidence: Optional[int] = None
    support_explanation: Optional[str] = None
    support_check: Optional[SupportCheckResult] = None  # full structured result
    existence_status: Optional[str] = None  # verified, not_found, invalid_reporter, ambiguous, unable_to_verify
    existence_details: Optional[dict] = None  # matched case data from CourtListener

    class Config:
        from_attributes = True


# Document schemas
class DocumentResponse(BaseModel):
    id: str
    name: str
    size: int
    type: str  # file type
    upload_date: datetime
    status: str  # uploaded, processing, complete, error
    citations: Optional[List[CitationResponse]] = None

    class Config:
        from_attributes = True


class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]


class ExtractionSummary(BaseModel):
    citations: int = 0
    quotations: int = 0
    parentheticals: int = 0
    legal_propositions: int = 0
    headings: int = 0
    footnotes: int = 0


class ReviewCandidateResponse(BaseModel):
    id: str
    citation_id: Optional[str] = None
    category: str
    document_text: str
    concern: str
    explanation: str
    supporting_quote: str
    authority_name: str
    source_url: Optional[str] = None
    source_page: Optional[str] = None
    source_paragraph: Optional[str] = None
    confidence: int
    suggested_action: str
    status: str
    reviewer_note: Optional[str] = None

    class Config:
        from_attributes = True


class ReviewCandidateUpdate(BaseModel):
    status: Optional[str] = None
    reviewer_note: Optional[str] = None


# Knowledge schemas
class KnowledgeEntryResponse(BaseModel):
    id: str
    title: str
    category: str
    content: str
    last_updated: datetime
    is_pinned: Optional[bool] = False

    class Config:
        from_attributes = True


class KnowledgeEntryCreate(BaseModel):
    title: str
    category: str
    content: str
    is_pinned: Optional[bool] = False


class KnowledgeEntryUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    is_pinned: Optional[bool] = None


# Missing citation flag schema
class MissingCitationFlag(BaseModel):
    """A sentence flagged as making a legal/factual assertion without a nearby citation."""
    text: str
    char_start: int  # approximate character offset in the document text
    reason: str  # LLM-generated one-sentence explanation


# Analysis result schema
class AnalysisResponse(BaseModel):
    document_id: str
    document_name: str
    review_confidence: str
    citations_reviewed: int
    case_authorities_detected: int
    authorities_retrieved: int
    authority_coverage_percent: int
    review_candidates: int
    category_counts: Dict[str, int]
    candidate_status_counts: Dict[str, int]
    extraction_summary: ExtractionSummary
    authority_review_status: str
    scope_notice: str
    candidates: List[ReviewCandidateResponse]
    missing_citations: Optional[List[MissingCitationFlag]] = None
    citations: List[CitationResponse]


# Citation Q&A schemas
class CitationQuestion(BaseModel):
    """Request body for asking a question about a citation."""
    question: str


class CitationAnswer(BaseModel):
    """LLM-generated answer to a citation Q&A question."""
    answer: str
    citation_id: str


# Health check
class HealthResponse(BaseModel):
    status: str
    version: str
