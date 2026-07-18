"""Conservative structural extraction for the document review summary."""

import re


QUOTE_PATTERN = re.compile(r'[\u201c"]([^\u201d"\n]{8,})[\u201d"]')
PARENTHETICAL_PATTERN = re.compile(r"\([^()\n]{8,160}\)")
FOOTNOTE_PATTERN = re.compile(r"(?m)^\s*(?:\[?\d+\]?|\d+\.)\s+\S")
PROPOSITION_PATTERN = re.compile(
    r"(?i)\b(?:holds?|held|requires?|prohibits?|permits?|establishes?|"
    r"because|therefore|accordingly|must|may|shall)\b"
)


def extract_document_structure(text: str, citation_count: int) -> dict:
    """Return transparent counts; this is extraction, not legal judgment."""
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    headings = sum(
        1
        for line in lines
        if len(line) <= 100
        and (
            line.isupper()
            or bool(re.match(r"^(?:[IVX]+\.|[A-Z]\.|\d+\.)\s+", line))
        )
    )
    return {
        "citations": citation_count,
        "quotations": len(QUOTE_PATTERN.findall(text)),
        "parentheticals": len(PARENTHETICAL_PATTERN.findall(text)),
        "legal_propositions": sum(1 for sentence in re.split(r"(?<=[.!?])\s+", text) if PROPOSITION_PATTERN.search(sentence)),
        "headings": headings,
        "footnotes": len(FOOTNOTE_PATTERN.findall(text)),
    }


def quotations_in_context(text: str) -> list[str]:
    """Extract substantive quotations for deterministic verification."""
    return [match.strip() for match in QUOTE_PATTERN.findall(text) if len(match.split()) >= 4]
