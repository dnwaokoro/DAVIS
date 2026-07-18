"""Legal citation extraction and parsing service"""
import re
from dataclasses import dataclass
from typing import List, Optional

# Common US reporter abbreviations (expanded Bluebook T2 coverage)
REPORTERS = {
    # --- Supreme Court / National ---
    "U.S.", "US",
    "S.Ct.", "SCt",
    "L.Ed.", "LEd",
    "L.Ed.2d", "LEd2d",
    "L.Ed.3d", "LEd3d",
    "L.Ed.4th", "LEd4th",

    # --- Federal Appellate ---
    "F.", "F.2d", "F.3d", "F.4th",
    "Fed.Appx.",

    # --- Federal Trial / Specialty ---
    "F.Supp.", "F.Supp.2d", "F.Supp.3d",
    "Bankr.", "B.R.", "B.L.R.",
    "Fed.Cl.", "Ct.Cl.",
    "M.J.A.R.",

    # --- Regional Reporters ---
    "A.", "A.2d", "A.3d",            # Atlantic
    "N.E.", "N.E.2d", "N.E.3d",      # Northeastern
    "S.E.", "S.E.2d",                # Southeastern
    "S.W.", "S.W.2d", "S.W.3d",      # Southwestern
    "N.W.", "N.W.2d", "N.W.3d",      # Northwestern
    "P.", "P.2d", "P.3d",            # Pacific
    "So.", "So.2d", "So.3d",         # Southern

    # --- DC ---
    "App.D.C.",

    # --- California ---
    "Cal.", "Cal.App.", "Cal.App.2d", "Cal.App.3d", "Cal.App.4th",

    # --- Alabama ---
    "Ala.", "Ala.App.",

    # --- Arizona ---
    "Ariz.", "Ariz.App.",

    # --- Arkansas ---
    "Ark.", "Ark.App.",

    # --- Colorado ---
    "Colo.", "Colo.App.",

    # --- Connecticut ---
    "Conn.", "Conn.App.", "Conn.Super.",

    # --- Delaware ---
    "Del.", "Del.Super.", "Del.Ch.",

    # --- Florida ---
    "Fla.", "Fla.App.", "Fla.App.2d", "Fla.App.3d",

    # --- Georgia ---
    "Ga.", "Ga.App.",

    # --- Hawaii ---
    "Haw.",

    # --- Idaho ---
    "Idaho",

    # --- Illinois ---
    "Ill.", "Ill.App.", "Ill.App.2d",

    # --- Indiana ---
    "Ind.",

    # --- Iowa ---
    "Iowa",

    # --- Kansas ---
    "Kan.",

    # --- Kentucky ---
    "Ky.", "Ky.App.",

    # --- Louisiana ---
    "La.",

    # --- Maine ---
    "Me.",

    # --- Maryland ---
    "Md.", "Md.App.", "Md.Super.",

    # --- Massachusetts ---
    "Mass.", "Mass.App.",

    # --- Michigan ---
    "Mich.", "Mich.App.",

    # --- Minnesota ---
    "Minn.",

    # --- Mississippi ---
    "Miss.",

    # --- Missouri ---
    "Mo.", "Mo.App.",

    # --- Montana ---
    "Mont.",

    # --- Nebraska ---
    "Neb.",

    # --- Nevada ---
    "Nev.",

    # --- New Hampshire ---
    "N.H.",

    # --- New Jersey ---
    "N.J.", "N.J.Super.",

    # --- New Mexico ---
    "N.M.", "N.M.App.",

    # --- New York ---
    "N.Y.", "N.Y.S.", "N.Y.S.2d", "N.Y.S.3d",
    "A.D.2d", "A.D.3d",              # Appellate Division
    "Misc.", "Misc.2d", "Misc.3d",   # Miscellaneous

    # --- North Carolina ---
    "N.C.", "N.C.App.",

    # --- North Dakota ---
    "N.D.",

    # --- Ohio ---
    "Ohio St.", "Ohio St.3d",
    "Ohio Misc.", "Ohio Misc.3d",
    "Ohio App.", "Ohio App.3d",

    # --- Oklahoma ---
    "Okla.", "Okla.Civ.", "Okla.Crim.",

    # --- Oregon ---
    "Or.",

    # --- Pennsylvania ---
    "Pa.", "Pa.Super.", "Pa.Commonwealth",

    # --- Rhode Island ---
    "R.I.",

    # --- South Carolina ---
    "S.C.",

    # --- South Dakota ---
    "S.D.",

    # --- Tennessee ---
    "Tenn.",

    # --- Texas ---
    "Tex.", "Tex.App.",

    # --- Utah ---
    "Utah",

    # --- Vermont ---
    "Vt.",

    # --- Virginia ---
    "Va.", "Va.App.",

    # --- Washington ---
    "Wash.", "Wash.App.",

    # --- West Virginia ---
    "W.Va.",

    # --- Wisconsin ---
    "Wis.", "Wis.2d",

    # --- Wyoming ---
    "Wyo.",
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


def _clean_case_name(value: str) -> str:
    """Trim sentence context and citation signals from a regex case-name match."""
    normalized = re.sub(r'\s+', ' ', value).strip()
    sentence_parts = re.split(r'(?<!v\.)(?<=[.!?])\s+(?=[A-Z])', normalized)
    case_name = sentence_parts[-1]
    return re.sub(
        r'^(?:See(?: also)?|But see|Cf\.|Accord|Compare|But compare|E\.g\.,?)\s+',
        '',
        case_name,
        flags=re.IGNORECASE,
    ).strip()


def extract_citations(text: str) -> List[ParsedCitation]:
    """Extract legal citations from document text using regex patterns."""
    citations: list[tuple[int, ParsedCitation]] = []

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
        case_name = _clean_case_name(match.group(1))
        raw_text = f"{case_name}, {match.group(2)} {match.group(3)} {match.group(4)}"
        if match.group(5):
            raw_text += f", at {match.group(5)}"
        raw_text += f" ({match.group(6)})"

        citations.append((match.start(), ParsedCitation(
            raw_text=raw_text,
            case_name=case_name,
            volume=int(match.group(2)),
            reporter=match.group(3),
            page=int(match.group(4)),
            pin_cite=match.group(5),
            year=int(match.group(6)),
        )))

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
        case_name = _clean_case_name(match.group(1))

        # Skip if already captured by pattern 1
        raw = f"{case_name}, {match.group(2)} {match.group(3)} {match.group(4)}"
        if match.group(5):
            raw += f", at {match.group(5)}"
        if not any(citation.raw_text.startswith(raw) for _, citation in citations):
            citations.append((match.start(), ParsedCitation(
                raw_text=raw,
                case_name=case_name,
                volume=int(match.group(2)),
                reporter=match.group(3),
                page=int(match.group(4)),
                pin_cite=match.group(5),
                year=None,
            )))

    # Pattern 3: Statutory citations (e.g., "42 U.S.C. § 1983")
    pattern_statute = re.compile(
        r'(\d+)\s+(U\.S\.C\.)\s+§\s+([\d\w\.\(\)\-]+)'
    )

    for match in pattern_statute.finditer(text):
        citations.append((match.start(), ParsedCitation(
            raw_text=match.group(0),
            case_name=f"{match.group(1)} U.S.C. § {match.group(3)}",
            reporter="U.S.C.",
            volume=int(match.group(1)),
            page=None,
            year=None,
        )))

    # Pattern 4: Federal Rules (e.g., "Fed. R. Civ. P. 12(b)(6)")
    pattern_rule = re.compile(
        r'(Fed\.\s+R\.\s+(?:Civ\.\s+P\.|Crim\.\s+P\.|Evid\.)\s+[\d\w\.\(\)\,]+)'
    )

    for match in pattern_rule.finditer(text):
        citations.append((match.start(), ParsedCitation(
            raw_text=match.group(0),
            case_name=match.group(0),
            reporter=None,
            volume=None,
            page=None,
            year=None,
        )))

    # Deduplicate by raw_text
    seen = set()
    unique_citations = []
    for _, citation in sorted(citations, key=lambda item: item[0]):
        if citation.raw_text not in seen:
            seen.add(citation.raw_text)
            unique_citations.append(citation)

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
    sentences = re.split(
        r'(?<!v\.)(?<!Fed\.)(?<!R\.)(?<!Civ\.)(?<!Crim\.)(?<!U\.S\.)(?<=[.!?])\s+(?=[A-Z])',
        excerpt,
    )
    citation_sentence = None
    for s in sentences:
        if citation_raw in s:
            citation_sentence = s
            break

    return {
        "excerpt": citation_sentence or excerpt,
        "argument_context": excerpt[:300] if len(excerpt) > 300 else excerpt,
    }


def normalize_reporter(reporter: str) -> str:
    """Normalize reporter abbreviation to standard Bluebook form."""
    reporter_map = {
        # Periodless federal variants
        "US": "U.S.",
        "SCt": "S.Ct.",
        "LEd": "L.Ed.",
        "LEd2d": "L.Ed.2d",
        "LEd3d": "L.Ed.3d",
        "LEd4th": "L.Ed.4th",
        "FSupp": "F.Supp.",
        "FSupp2d": "F.Supp.2d",
        "FSupp3d": "F.Supp.3d",
        "FedAppx": "Fed.Appx.",
        "Bankr": "Bankr.",
        "FedCl": "Fed.Cl.",
        "CtCl": "Ct.Cl.",
        "MJAR": "M.J.A.R.",
        "BR": "B.R.",
        "BLR": "B.L.R.",
        # Periodless regional variants
        "A2d": "A.2d",
        "A3d": "A.3d",
        "NE": "N.E.",
        "NE2d": "N.E.2d",
        "NE3d": "N.E.3d",
        "SE": "S.E.",
        "SE2d": "S.E.2d",
        "SW": "S.W.",
        "SW2d": "S.W.2d",
        "SW3d": "S.W.3d",
        "NW": "N.W.",
        "NW2d": "N.W.2d",
        "NW3d": "N.W.3d",
        "P2d": "P.2d",
        "P3d": "P.3d",
        "So2d": "So.2d",
        "So3d": "So.3d",
        # Periodless California variants
        "CalApp": "Cal.App.",
        "CalApp2d": "Cal.App.2d",
        "CalApp3d": "Cal.App.3d",
        "CalApp4th": "Cal.App.4th",
        # Periodless New York variants
        "NYS": "N.Y.S.",
        "NYS2d": "N.Y.S.2d",
        "NYS3d": "N.Y.S.3d",
        "AD2d": "A.D.2d",
        "AD3d": "A.D.3d",
        "Misc2d": "Misc.2d",
        "Misc3d": "Misc.3d",
        # Periodless state reporter variants
        "AlaApp": "Ala.App.",
        "ArizApp": "Ariz.App.",
        "ArkApp": "Ark.App.",
        "ColoApp": "Colo.App.",
        "ConnApp": "Conn.App.",
        "ConnSuper": "Conn.Super.",
        "DelSuper": "Del.Super.",
        "DelCh": "Del.Ch.",
        "FlaApp": "Fla.App.",
        "FlaApp2d": "Fla.App.2d",
        "FlaApp3d": "Fla.App.3d",
        "GaApp": "Ga.App.",
        "IllApp": "Ill.App.",
        "IllApp2d": "Ill.App.2d",
        "KyApp": "Ky.App.",
        "MdApp": "Md.App.",
        "MdSuper": "Md.Super.",
        "MassApp": "Mass.App.",
        "MichApp": "Mich.App.",
        "MoApp": "Mo.App.",
        "NJSuper": "N.J.Super.",
        "NMApp": "N.M.App.",
        "NCApp": "N.C.App.",
        "OhioSt": "Ohio St.",
        "OhioSt3d": "Ohio St.3d",
        "OhioMisc": "Ohio Misc.",
        "OhioMisc3d": "Ohio Misc.3d",
        "OhioApp": "Ohio App.",
        "OhioApp3d": "Ohio App.3d",
        "OklaCiv": "Okla.Civ.",
        "OklaCrim": "Okla.Crim.",
        "PaSuper": "Pa.Super.",
        "PaCommonwealth": "Pa.Commonwealth",
        "TexApp": "Tex.App.",
        "VaApp": "Va.App.",
        "WashApp": "Wash.App.",
        "Wis2d": "Wis.2d",
        # Already-normalized identity entries
        "F.2d": "F.2d",
        "F.3d": "F.3d",
        "F.4th": "F.4th",
        # Common aliases
        "USC": "U.S.C.",
        "USCA": "U.S.C.A.",
        "N.Y.": "N.Y.",
        "W.Va.": "W.Va.",
        "N.H.": "N.H.",
        "N.J.": "N.J.",
        "N.C.": "N.C.",
        "N.M.": "N.M.",
        "N.D.": "N.D.",
        "R.I.": "R.I.",
        "S.C.": "S.C.",
        "S.D.": "S.D.",
        "Vt.": "Vt.",
        "Me.": "Me.",
    }
    return reporter_map.get(reporter, reporter)
