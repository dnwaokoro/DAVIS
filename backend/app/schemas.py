"""Pydantic schemas for request/response validation"""

from pydantic import BaseModel
from typing import Optional, List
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


# Analysis result schema
class AnalysisResponse(BaseModel):
    document_id: str
    total_citations: int
    verified: int
    warnings: int
    errors: int
    validity_score: Optional[int] = None  # 0-100, based on formatting + metadata
    support_score: Optional[int] = None  # 0-100, avg of support check confidence
    overall_score: Optional[int] = None  # blended validity + support
    supported_citations: Optional[int] = None  # count of "supported"
    unsupported_citations: Optional[int] = None  # count of "weak" + "misleading"
    citations: List[CitationResponse]


# Health check
class HealthResponse(BaseModel):
    status: str
    version: str
