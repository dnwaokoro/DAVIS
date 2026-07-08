"""Legal citation extraction and parsing service"""
import re
from dataclasses import dataclass
from typing import List, Optional

# Common US reporter abbreviations (subset of major reporters)
REPORTERS = {
    "U.S.", "US", "S.Ct.", "SCt", "L.Ed.", "LEd", "L.Ed.2d", "LEd2d", "L.Ed.3d", "LEd3d",
    "F.", "F.Supp.", "F.Supp.2d", "F.Supp.3d",
    "F.2d", "F.3d", "F.4th",
    "Fed.Appx.",
    "A.", "A.2d", "A.3d",
    "N.E.", "N.E.2d", "N.E.3d",
    "S.E.", "S.E.2d",
    "S.W.", "S.W.2d", "S.W.3d",
    "N.W.", "N.W.2d", "N.W.3d",
    "P.", "P.2d", "P.3d",
    "So.", "So.2d", "So.3d",
    "Cal.", "Cal.App.", "Cal.App.2d", "Cal.App.3d", "Cal.App.4th",
    "App.D.C.",
}

# Court name patterns
COURT_PATTERNS = {
    "Supreme Court": r"(Supreme\s+Court|SCOTUS|U\.S\.)",
    "Court of Appeals": r"(Court\s+of\s+Appeals|Circ\.|F\.\d*)",
    "District Court": r"(District\s+Court|Dist\.)",
}

# Known invalidated/overruled landmark cases (partial list for demo)
OVERRULED_CASES = {
    "roe v. wade": {
        "overruled_by": "Dobbs v. Jackson Women's Health Organization, 597 U.S. ___ (2022)",
        "year": 1973,
    },
    "kelo v. city of new london": {
        "note": "Still valid but highly criticized; many states passed protective legislation",
        "year": 2005,
    },
    "plessy v. ferguson": {
        "overruled_by": "Brown v. Board of Education, 347 U.S. 483 (1954)",
        "year": 1896,
    },
}

# Bluebook Table T1 common abbreviations
T1_ABBREVIATIONS = {
    "Association": "Ass'n",
    "Company": "Co.",
    "Commission": "Comm'n",
    "Committee": "Comm.",
    "Corporation": "Corp.",
    "University": "Univ.",
    "Educational": "Educ.",
    "Board": "Bd.",
    "Brothers": "Bros.",
    "Company": "Co.",
    "County": "Cty.",
    "Fathers": "Frs.",
    "Incorporated": "Inc.",
    "Magazine": "Mag.",
    "Publishing": "Pub.",
    "Society": "Soc.",
    "Union": "Un.",
}


@dataclass
class ParsedCitation:
    """Structured representation of a parsed legal citation."""
    raw_text: str
    case_name: str
    reporter: Optional[str] = None
    volume: Optional[int] = None
    page: Optional[int] = None
    year: Optional[int] = None
    court: Optional[str] = None
    pin_cite: Optional[str] = None


def extract_citations(text: str) -> List[ParsedCitation]:
    """Extract legal citations from document text using regex patterns."""
    citations = []

    # Pattern 1: Standard case citation: Case Name, Volume Reporter Page (Year)
    # e.g., "Roe v. Wade, 410 U.S. 113 (1973)"
    pattern_standard = re.compile(
        r'([A-Z][A-Za-z\.\'\-\s]+?\s+v\.\s+[A-Z][A-Za-z\.\'\-\s]+?),\s+'  # Case name
        r'(\d+)\s+'  # Volume
        r'(' + '|'.join(re.escape(r) for r in sorted(REPORTERS, key=len, reverse=True)) + r')\s+'  # Reporter
        r'(\d+)'  # Page
        r'(?:,\s+at\s+(\d+(?:\-\d+)?))?'  # Optional pin cite
        r'\s*\((\d{4})\)'  # Year in parentheses
    )

    for match in pattern_standard.finditer(text):
        case_name = match.group(1).strip()
        # Clean up excessive whitespace
        case_name = re.sub(r'\s+', ' ', case_name)
        # Remove leading signal words
        case_name = re.sub(r'^(See|But see|Cf\.\s+|Accord|Compare|But compare)\s+', '', case_name)

        citations.append(ParsedCitation(
            raw_text=match.group(0),
            case_name=case_name,
            volume=int(match.group(2)),
            reporter=match.group(3),
            page=int(match.group(4)),
            pin_cite=match.group(5),
            year=int(match.group(6)),
        ))

    # Pattern 2: Case without year: Case Name, Volume Reporter Page
    pattern_no_year = re.compile(
        r'([A-Z][A-Za-z\.\'\-\s]+?\s+v\.\s+[A-Z][A-Za-z\.\'\-\s]+?),\s+'
        r'(\d+)\s+'
        r'(' + '|'.join(re.escape(r) for r in sorted(REPORTERS, key=len, reverse=True)) + r')\s+'
        r'(\d+)'
        r'(?:,\s+at\s+(\d+(?:\-\d+)?))?'
        r'(?!\s*\()'  # Not followed by parentheses (year)
    )

    for match in pattern_no_year.finditer(text):
        case_name = match.group(1).strip()
        case_name = re.sub(r'\s+', ' ', case_name)
        case_name = re.sub(r'^(See|But see|Cf\.\s+|Accord|Compare|But compare)\s+', '', case_name)

        # Skip if already captured by pattern 1
        raw = match.group(0)
        if not any(c.raw_text.startswith(raw) for c in citations):
            citations.append(ParsedCitation(
                raw_text=raw,
                case_name=case_name,
                volume=int(match.group(2)),
                reporter=match.group(3),
                page=int(match.group(4)),
                pin_cite=match.group(5),
                year=None,
            ))

    # Pattern 3: Statutory citations (e.g., "42 U.S.C. § 1983")
    pattern_statute = re.compile(
        r'(\d+)\s+(U\.S\.C\.)\s+§\s+([\d\w\.\(\)\-]+)'
    )

    for match in pattern_statute.finditer(text):
        citations.append(ParsedCitation(
            raw_text=match.group(0),
            case_name=f"{match.group(1)} U.S.C. § {match.group(3)}",
            reporter="U.S.C.",
            volume=int(match.group(1)),
            page=None,
            year=None,
        ))

    # Pattern 4: Federal Rules (e.g., "Fed. R. Civ. P. 12(b)(6)")
    pattern_rule = re.compile(
        r'(Fed\.\s+R\.\s+(?:Civ\.\s+P\.|Crim\.\s+P\.|Evid\.)\s+[\d\w\.\(\)\,]+)'
    )

    for match in pattern_rule.finditer(text):
        citations.append(ParsedCitation(
            raw_text=match.group(0),
            case_name=match.group(0),
            reporter=None,
            volume=None,
            page=None,
            year=None,
        ))

    # Deduplicate by raw_text
    seen = set()
    unique_citations = []
    for c in citations:
        if c.raw_text not in seen:
            seen.add(c.raw_text)
            unique_citations.append(c)

    return unique_citations


def extract_context_window(text: str, citation_raw: str, window_chars: int = 200) -> dict:
    """Extract the surrounding text context for a citation."""
    idx = text.find(citation_raw)
    if idx == -1:
        return {"excerpt": None, "argument_context": None}

    start = max(0, idx - window_chars)
    end = min(len(text), idx + len(citation_raw) + window_chars)

    excerpt = text[start:end].strip()
    # Clean up whitespace
    excerpt = re.sub(r'\s+', ' ', excerpt)

    # Try to identify the sentence containing the citation
    sentences = re.split(r'(?<=[.!?])\s+', excerpt)
    citation_sentence = None
    for s in sentences:
        if citation_raw[:30] in s or any(word in s for word in citation_raw.split()[:3]):
            citation_sentence = s
            break

    return {
        "excerpt": citation_sentence or excerpt,
        "argument_context": excerpt[:300] if len(excerpt) > 300 else excerpt,
    }


def normalize_reporter(reporter: str) -> str:
    """Normalize reporter abbreviation to standard Bluebook form."""
    reporter_map = {
        "US": "U.S.",
        "SCt": "S.Ct.",
        "LEd": "L.Ed.",
        "LEd2d": "L.Ed.2d",
        "LEd3d": "L.Ed.3d",
        "F.2d": "F.2d",
        "F.3d": "F.3d",
        "F.4th": "F.4th",
    }
    return reporter_map.get(reporter, reporter)
