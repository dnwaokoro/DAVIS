"""Export transparent, evidence-backed document review reports."""

import json
from datetime import datetime, timezone

from app.schemas import AnalysisResponse


def generate_markdown_report(analysis: AnalysisResponse, document_name: str) -> str:
    lines = [
        "# SoundCite Document Review",
        "",
        f"**Document:** {document_name}",
        f"**Generated:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
        f"**Review confidence:** {analysis.review_confidence}",
        "",
        "> SoundCite identifies portions that may warrant closer human review. Suggestions are not legal conclusions and no document text was changed.",
        "",
        "## Review summary",
        "",
        f"- Citations extracted: {analysis.citations_reviewed}",
        f"- Supported case authorities detected: {analysis.case_authorities_detected}",
        f"- Authorities retrieved: {analysis.authorities_retrieved} ({analysis.authority_coverage_percent}% evidence coverage)",
        f"- Review Candidates: {analysis.review_candidates}",
        f"- Awaiting review: {analysis.candidate_status_counts.get('pending', 0)}",
        f"- Accepted: {analysis.candidate_status_counts.get('accepted', 0)}",
        f"- Dismissed: {analysis.candidate_status_counts.get('dismissed', 0)}",
        f"- Marked for team review: {analysis.candidate_status_counts.get('team_review', 0)}",
        f"- Authority review status: {analysis.authority_review_status}",
        f"- Prototype scope: {analysis.scope_notice}",
        "",
        "## Review Candidates",
        "",
    ]

    if not analysis.candidates:
        lines.append("No evidence-backed Review Candidates were surfaced.")
        lines.append("")

    for index, candidate in enumerate(analysis.candidates, 1):
        lines.extend([
            f"### Review Candidate #{index}",
            "",
            f"**Category:** {candidate.category}",
            f"**Reviewer status:** {candidate.status.replace('_', ' ').title()}",
            f"**Confidence:** {_confidence_label(candidate.confidence)} ({candidate.confidence}%)",
            "",
            "**Document text**",
            "",
            f"> {candidate.document_text}",
            "",
            f"**Concern:** {candidate.concern}",
            "",
            f"**Why it was flagged:** {candidate.explanation}",
            "",
            "**Supporting authority**",
            "",
            f"> {candidate.supporting_quote}",
            "",
            f"{candidate.authority_name}{_locator(candidate.source_page, candidate.source_paragraph)}",
        ])
        if candidate.source_url:
            lines.append(f"Source: {candidate.source_url}")
        lines.extend(["", f"**Suggested action:** {candidate.suggested_action}"])
        if candidate.reviewer_note:
            lines.extend(["", f"**Reviewer note:** {candidate.reviewer_note}"])
        lines.extend(["", "---", ""])

    return "\n".join(lines)


def generate_json_report(analysis: AnalysisResponse, document_name: str) -> str:
    return json.dumps(
        {
            "product": "SoundCite",
            "engine": "Cite.ly",
            "document": document_name,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "disclaimer": "Review Candidates are suggestions for human review, not legal conclusions.",
            "summary": {
                "review_confidence": analysis.review_confidence,
                "citations_extracted": analysis.citations_reviewed,
                "case_authorities_detected": analysis.case_authorities_detected,
                "authorities_retrieved": analysis.authorities_retrieved,
                "authority_coverage_percent": analysis.authority_coverage_percent,
                "review_candidates": analysis.review_candidates,
                "category_counts": analysis.category_counts,
                "candidate_status_counts": analysis.candidate_status_counts,
                "authority_review_status": analysis.authority_review_status,
                "prototype_scope": analysis.scope_notice,
                "extraction_summary": analysis.extraction_summary.model_dump(),
            },
            "candidates": [candidate.model_dump() for candidate in analysis.candidates],
        },
        indent=2,
    )


def _confidence_label(confidence: int) -> str:
    return "High confidence" if confidence >= 80 else "Medium confidence" if confidence >= 60 else "Low confidence"


def _locator(page: str | None, paragraph: str | None) -> str:
    parts = []
    if page:
        parts.append(f"page {page}")
    if paragraph:
        parts.append(f"paragraph {paragraph}")
    return f" — {', '.join(parts)}" if parts else ""
