"""Report export utility"""
import json
from datetime import datetime, timezone
from typing import List

from app.schemas import CitationResponse, AnalysisResponse


def generate_markdown_report(analysis: AnalysisResponse, document_name: str) -> str:
    """Generate a Markdown report from analysis results."""
    lines = []
    lines.append(f"# SoundCite Citation Analysis Report")
    lines.append(f"")
    lines.append(f"**Document:** {document_name}")
    lines.append(f"**Date:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')}")
    lines.append(f"**Total Citations:** {analysis.total_citations}")
    lines.append(f"")
    lines.append(f"## Summary")
    lines.append(f"- ✅ **Verified:** {analysis.verified}")
    lines.append(f"- ⚠️ **Warnings:** {analysis.warnings}")
    lines.append(f"- ❌ **Errors:** {analysis.errors}")
    lines.append(f"")
    lines.append(f"---")
    lines.append(f"")

    for i, citation in enumerate(analysis.citations, 1):
        status_icon = {"verified": "✅", "warning": "⚠️", "error": "❌", "unknown": "❓"}.get(citation.status, "❓")
        lines.append(f"## Citation {i}: {citation.case_name}")
        lines.append(f"")
        lines.append(f"- **Status:** {status_icon} {citation.status}")
        lines.append(f"- **Confidence:** {citation.confidence}%")
        lines.append(f"- **Formatted:** `{citation.formatted}`")
        lines.append(f"- **Raw:** `{citation.raw_text}`")
        lines.append(f"")

        if citation.formatting_issues:
            lines.append(f"**Formatting Issues:**")
            for issue in citation.formatting_issues:
                lines.append(f"  - {issue}")
            lines.append(f"")

        if citation.excerpt:
            lines.append(f"**Excerpt:**")
            lines.append(f"> {citation.excerpt}")
            lines.append(f"")

        if citation.argument_context:
            lines.append(f"**Context:** {citation.argument_context}")
            lines.append(f"")

        lines.append(f"---")
        lines.append(f"")

    return "\n".join(lines)


def generate_json_report(analysis: AnalysisResponse, document_name: str) -> str:
    """Generate a JSON report from analysis results."""
    report = {
        "document": document_name,
        "date": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "total_citations": analysis.total_citations,
            "verified": analysis.verified,
            "warnings": analysis.warnings,
            "errors": analysis.errors,
        },
        "citations": [
            {
                "id": c.id,
                "case_name": c.case_name,
                "formatted": c.formatted,
                "raw_text": c.raw_text,
                "status": c.status,
                "confidence": c.confidence,
                "formatting_issues": c.formatting_issues,
                "excerpt": c.excerpt,
                "argument_context": c.argument_context,
            }
            for c in analysis.citations
        ],
    }
    return json.dumps(report, indent=2)
