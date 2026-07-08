"""Bluebook formatting validation service"""
from typing import List, Tuple
from app.services.citation_parser import ParsedCitation, normalize_reporter, T1_ABBREVIATIONS, OVERRULED_CASES


def check_bluebook_formatting(citation: ParsedCitation) -> Tuple[str, List[str]]:
    """
    Check a parsed citation against Bluebook formatting rules.
    Returns (formatted_citation, list_of_issues).
    """
    issues = []

    # Check 1: Reporter abbreviation
    if citation.reporter:
        normalized = normalize_reporter(citation.reporter)
        if normalized != citation.reporter:
            issues.append(f"Reporter abbreviation should be \"{normalized}\" not \"{citation.reporter}\"")

    # Check 2: Case name abbreviation (Table T1)
    case_name_issues = check_case_name_abbreviations(citation.case_name)
    issues.extend(case_name_issues)

    # Check 3: Year in parentheses
    if citation.year and citation.reporter:
        # Case citations should have year in parentheses
        if "(" not in citation.raw_text or f"({citation.year})" not in citation.raw_text:
            issues.append("Missing parentheses around year")

    # Check 4: Volume and page format
    if citation.volume and citation.reporter and citation.page:
        expected_format = f"{citation.volume} {normalize_reporter(citation.reporter)} {citation.page}"
        if expected_format not in citation.raw_text:
            # Check if the numbers are present but formatting is off
            if str(citation.volume) in citation.raw_text and str(citation.page) in citation.raw_text:
                issues.append(f"Standard format should be: {expected_format}")

    # Check 5: Pin cite format
    if citation.pin_cite:
        if "at" not in citation.raw_text.lower():
            issues.append("Pin cite should use \"at\" before page number")
        # Check for excessive pin cite range (>5 pages)
        if "-" in citation.pin_cite:
            try:
                start, end = citation.pin_cite.split("-")
                if int(end) - int(start) > 5:
                    issues.append("Pin cite spans more than 5 pages")
            except ValueError:
                pass

    # Build formatted citation
    formatted = build_formatted_citation(citation)

    return formatted, issues


def check_case_name_abbreviations(case_name: str) -> List[str]:
    """Check if case name uses proper Bluebook Table T1 abbreviations."""
    issues = []
    words = case_name.replace(",", " ").replace(".", " ").split()

    for full_word, abbr in T1_ABBREVIATIONS.items():
        if full_word in case_name and abbr not in case_name:
            issues.append(f"\"{full_word}\" in case name should be abbreviated as \"{abbr}\" per Bluebook Table T1")

    return issues


def build_formatted_citation(citation: ParsedCitation) -> str:
    """Build a properly formatted Bluebook citation string."""
    parts = [citation.case_name]

    if citation.volume and citation.reporter and citation.page:
        reporter = normalize_reporter(citation.reporter)
        parts_str = f"{citation.volume} {reporter} {citation.page}"
        if citation.pin_cite:
            parts_str += f", at {citation.pin_cite}"
        if citation.year:
            parts_str += f" ({citation.year})"
        parts = [citation.case_name + ", " + parts_str]

    return "".join(parts) + "."


def assess_confidence(citation: ParsedCitation, formatting_issues: List[str]) -> int:
    """
    Assess confidence score (0-100) for a citation.
    Higher score = more confident the citation is correct and properly formatted.
    """
    score = 80  # Base score

    # Deduct for formatting issues
    score -= len(formatting_issues) * 10

    # Bonus for complete citation
    if citation.volume and citation.reporter and citation.page and citation.year:
        score += 10

    # Bonus for pin cite (shows precision)
    if citation.pin_cite:
        score += 5

    # Penalize for missing year
    if not citation.year:
        score -= 10

    # Penalize for missing reporter info
    if not citation.reporter:
        score -= 15

    # Check if case is overruled (major penalty)
    case_lower = citation.case_name.lower()
    for overruled_key in OVERRULED_CASES:
        if overruled_key in case_lower:
            score -= 40
            break

    # Clamp to 0-100
    return max(0, min(100, score))


def determine_status(citation: ParsedCitation, formatting_issues: List[str], confidence: int) -> str:
    """Determine citation status: verified, warning, error, or unknown."""
    # Check if case is overruled
    case_lower = citation.case_name.lower()
    for overruled_key in OVERRULED_CASES:
        if overruled_key in case_lower:
            return "error"

    # Error if critical formatting issues or very low confidence
    if confidence < 40 or len(formatting_issues) > 2:
        return "error"

    # Warning if some issues or moderate confidence
    if confidence < 70 or len(formatting_issues) > 0:
        return "warning"

    # Verified for high confidence and no issues
    return "verified"
