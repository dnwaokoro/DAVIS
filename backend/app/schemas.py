"""Pydantic schemas for request/response validation"""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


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
    citations: List[CitationResponse]


# Health check
class HealthResponse(BaseModel):
    status: str
    version: str
