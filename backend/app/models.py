"""SoundCite backend - Legal citation review API"""

from sqlalchemy import Column, String, Integer, Float, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime, timezone

from app.database import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    size = Column(Integer, nullable=False)
    file_type = Column(String, nullable=False)  # pdf, docx, txt
    storage_path = Column(String, nullable=False)
    upload_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    status = Column(String, default="uploaded")  # uploaded, processing, complete, error
    text_content = Column(Text, nullable=True)  # Extracted text for analysis


class Citation(Base):
    __tablename__ = "citations"

    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False)
    raw_text = Column(String, nullable=False)
    case_name = Column(String, nullable=False)
    reporter = Column(String, nullable=True)
    volume = Column(Integer, nullable=True)
    page = Column(Integer, nullable=True)
    year = Column(Integer, nullable=True)
    court = Column(String, nullable=True)
    formatted = Column(String, nullable=False)
    formatting_issues = Column(Text, nullable=False, default="[]")  # JSON array
    confidence = Column(Integer, nullable=False, default=50)
    excerpt = Column(Text, nullable=True)
    argument_context = Column(Text, nullable=True)
    status = Column(String, default="unknown")  # verified, warning, error, unknown
    support_level = Column(String, nullable=True)  # supported, weak, misleading
    support_confidence = Column(Integer, nullable=True)  # 0-100
    support_explanation = Column(Text, nullable=True)  # plain-language reason
    existence_status = Column(String, nullable=True)  # verified, not_found, invalid_reporter, ambiguous
    existence_details = Column(Text, nullable=True)  # JSON: matched case data from CourtListener


class ReviewCandidate(Base):
    """A traceable suggestion for human review, never an automated conclusion."""

    __tablename__ = "review_candidates"

    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    citation_id = Column(String, ForeignKey("citations.id"), nullable=True, index=True)
    category = Column(String, nullable=False)
    document_text = Column(Text, nullable=False)
    concern = Column(Text, nullable=False)
    explanation = Column(Text, nullable=False)
    supporting_quote = Column(Text, nullable=False)
    authority_name = Column(String, nullable=False)
    source_url = Column(String, nullable=True)
    source_page = Column(String, nullable=True)
    source_paragraph = Column(String, nullable=True)
    confidence = Column(Integer, nullable=False)
    suggested_action = Column(Text, nullable=False)
    status = Column(String, nullable=False, default="pending")
    reviewer_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class KnowledgeEntry(Base):
    __tablename__ = "knowledge_entries"

    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)  # bluebook, procedure, formatting, general
    content = Column(Text, nullable=False)
    last_updated = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_pinned = Column(Boolean, default=False)
