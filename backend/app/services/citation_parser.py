"""Legal citation extraction and parsing service"""
import re
from dataclasses import dataclass
from typing import List, Optional

from eyecite import clean_text, get_citations
from eyecite.models import (
    FullCaseCitation,
    FullJournalCitation,
    FullLawCitation,
    IdCitation,
    ShortCaseCitation,
    SupraCitation,
)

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
    "Cal.", "Cal.2d", "Cal.3d", "Cal.4th", "Cal.5th",
    "Cal.App.", "Cal.App.2d", "Cal.App.3d", "Cal.App.4th", "Cal.App.5th",
    "Cal.Rptr.", "Cal.Rptr.2d", "Cal.Rptr.3d",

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
    source_start: Optional[int] = None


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


_REPORTER_PATTERN = '|'.join(
    re.escape(reporter) for reporter in sorted(REPORTERS, key=len, reverse=True)
)
_PARTY_WORD_PATTERN = r"(?:[A-Z][A-Za-z0-9&.'’\-–—]*|of|the|and|for)"
_CASE_NAME_PATTERN = (
    rf"(?P<case_name>{_PARTY_WORD_PATTERN}"
    rf"(?:\s+{_PARTY_WORD_PATTERN}){{0,12}}\s+v\.\s+"
    rf"{_PARTY_WORD_PATTERN}(?:\s+{_PARTY_WORD_PATTERN}){{0,12}})"
)


def _normalize_extraction_text(value: str) -> str:
    """Normalize PDF whitespace without changing the legal content."""
    return clean_text(value.replace('\u00a0', ' '), ["all_whitespace", "underscores"]).strip()


def _court_from_parenthetical(parenthetical: str, year: int) -> Optional[str]:
    court = re.sub(rf'\b{year}\b.*$', '', parenthetical).strip(' ,')
    return court or None


def _citation_text_and_start(match: re.Match, case_name: str) -> tuple[str, int]:
    """Drop sentence context that a permissive case-name match may include."""
    matched_text = match.group(0).strip()
    case_offset = matched_text.rfind(case_name)
    if case_offset == -1:
        return matched_text, match.start()
    return matched_text[case_offset:].strip(), match.start() + case_offset


def _optional_int(value: object) -> Optional[int]:
    try:
        return int(str(value))
    except (TypeError, ValueError):
        return None


def _safe_full_span(citation: object, text: str) -> tuple[int, int]:
    """Bound an Eyecite full span when malformed punctuation makes it overrun."""
    start, end = citation.full_span()
    core_start, core_end = citation.span()

    # A repeated citation can make Eyecite pull the prior sentence into the
    # second citation's full span. Keep only the sentence containing the cite.
    prefix = text[start:core_start]
    sentence_starts = list(re.finditer(
        r'(?<!v\.)(?<!U\.S\.)(?<!Co\.)(?<!Inc\.)(?<!Mfrs\.)(?<=[.!?])\s+(?=[A-Z])',
        prefix,
    ))
    if sentence_starts:
        start += sentence_starts[-1].end()

    tail = text[core_end:end]
    sentence_break = re.search(r'(?P<stop>(?:\d|\))\.)\s+(?=[A-Z])', tail)
    if sentence_break:
        end = core_end + sentence_break.start('stop') + len(sentence_break.group('stop'))
    return start, end


def _case_name_from_eyecite(citation: FullCaseCitation, text: str, start: int) -> str:
    plaintiff = (citation.metadata.plaintiff or '').strip(' ,')
    defendant = (citation.metadata.defendant or '').strip(' ,')
    if plaintiff and defendant:
        return _clean_case_name(f"{plaintiff} v. {defendant}")

    core_start, _ = citation.span()
    prefix = text[start:core_start].rstrip(' ,')
    return _clean_case_name(prefix) or text[core_start:citation.span()[1]]


def _year_and_court(raw_text: str, metadata_year: object) -> tuple[Optional[int], Optional[str]]:
    years = re.findall(r'(?<!\d)((?:18|19|20)\d{2})(?!\d)', raw_text)
    year = _optional_int(years[0] if years else metadata_year)
    if not year:
        return None, None

    for parenthetical in re.findall(r'\(([^()]*)\)', raw_text):
        if str(year) in parenthetical:
            return year, _court_from_parenthetical(parenthetical, year)
    return year, None


def _short_form_span(citation: ShortCaseCitation, text: str) -> tuple[int, int]:
    """Eyecite can pull an Id. pin cite into the next short-form full span."""
    core_start, core_end = citation.span()
    antecedent = (citation.metadata.antecedent_guess or '').strip()
    if antecedent:
        prefix = text[max(0, core_start - len(antecedent) - 12):core_start]
        match = re.search(rf'{re.escape(antecedent)}\s*,\s*$', prefix, re.IGNORECASE)
        if match:
            return max(0, core_start - len(prefix)) + match.start(), core_end
    return citation.full_span()


def _legacy_citations(text: str) -> list[tuple[int, int, ParsedCitation]]:
    """Fallback for malformed citations and citation types Eyecite does not parse."""
    results: list[tuple[int, int, ParsedCitation]] = []
    case_patterns = [
        re.compile(
            _CASE_NAME_PATTERN
            + r'(?:\s*,\s*|\s+)(?P<volume>\d+)\s+'
            + rf'(?P<reporter>{_REPORTER_PATTERN})\s+(?P<page>\d+)'
            + r'(?:,\s+at\s+(?P<pin>\d+(?:[-–]\d+)?))?'
            + rf'(?:,\s+\d+\s+(?:{_REPORTER_PATTERN})\s+\d+)*'
            + r'(?:\s*\((?P<parenthetical>[^()]*(?P<year>\d{{4}}))\))?'
        ),
        re.compile(
            _CASE_NAME_PATTERN
            + r',?\s*\((?P<year>\d{4})\)\s+(?P<volume>\d+)\s+'
            + rf'(?P<reporter>{_REPORTER_PATTERN})\s+(?P<page>\d+)'
            + rf'(?:\s*\[\d+\s+(?:{_REPORTER_PATTERN})\s+\d+\])?'
        ),
    ]

    for pattern in case_patterns:
        for match in pattern.finditer(text):
            case_name = _clean_case_name(match.group('case_name'))
            raw_text, start = _citation_text_and_start(match, case_name)
            year = _optional_int(match.groupdict().get('year'))
            parenthetical = match.groupdict().get('parenthetical')
            results.append((start, match.end(), ParsedCitation(
                raw_text=raw_text,
                case_name=case_name,
                volume=_optional_int(match.group('volume')),
                reporter=match.group('reporter'),
                page=_optional_int(match.group('page')),
                pin_cite=match.groupdict().get('pin'),
                year=year,
                court=_court_from_parenthetical(parenthetical, year) if parenthetical and year else None,
                source_start=start,
            )))

    statute_pattern = re.compile(r'(\d+)\s+(U\.S\.C\.)\s+(?:§|Â§)\s+([\d\w.()\-]+)')
    for match in statute_pattern.finditer(text):
        results.append((match.start(), match.end(), ParsedCitation(
            raw_text=match.group(0),
            case_name=f"{match.group(1)} U.S.C. § {match.group(3)}",
            reporter="U.S.C.",
            volume=int(match.group(1)),
            source_start=match.start(),
        )))

    rule_pattern = re.compile(
        r'Fed\.\s+R\.\s+(?:Civ\.\s+P\.|Crim\.\s+P\.|Evid\.)\s+[\d\w.(),\-]+'
    )
    for match in rule_pattern.finditer(text):
        results.append((match.start(), match.end(), ParsedCitation(
            raw_text=match.group(0),
            case_name=match.group(0),
            source_start=match.start(),
        )))
    return results


def extract_citations(text: str) -> List[ParsedCitation]:
    """Extract legal citation mentions while grouping parallel case reporters."""
    normalized_text = _normalize_extraction_text(text)
    if not normalized_text:
        return []

    records: list[tuple[int, int, ParsedCitation]] = []
    case_groups: list[dict] = []

    for citation in get_citations(normalized_text, remove_ambiguous=False):
        if isinstance(citation, FullCaseCitation):
            start, end = _safe_full_span(citation, normalized_text)
            name = _case_name_from_eyecite(citation, normalized_text, start)
            group = next(
                (
                    item for item in case_groups
                    if item['name'].casefold() == name.casefold()
                    and start < item['end'] and end > item['start']
                ),
                None,
            )
            if group:
                group['start'] = min(group['start'], start)
                group['end'] = max(group['end'], end)
                group['citations'].append(citation)
            else:
                case_groups.append({
                    'start': start,
                    'end': end,
                    'name': name,
                    'citations': [citation],
                })
            continue

        if isinstance(citation, ShortCaseCitation):
            start, end = _short_form_span(citation, normalized_text)
            pin = (citation.metadata.pin_cite or '').removeprefix('at ').strip() or None
            name = citation.metadata.antecedent_guess or 'Short-form citation'
            records.append((start, end, ParsedCitation(
                raw_text=normalized_text[start:end].strip(),
                case_name=name,
                pin_cite=pin,
                source_start=start,
            )))
            continue

        if isinstance(citation, IdCitation):
            start, end = citation.full_span()
            pin = (citation.metadata.pin_cite or '').removeprefix('at ').strip() or None
            records.append((start, end, ParsedCitation(
                raw_text=normalized_text[start:end].strip(),
                case_name='Id.',
                pin_cite=pin,
                source_start=start,
            )))
            continue

        if isinstance(citation, SupraCitation):
            start, end = citation.full_span()
            antecedent = citation.metadata.antecedent_guess or 'Supra'
            pin = (citation.metadata.pin_cite or '').removeprefix('at ').strip() or None
            records.append((start, end, ParsedCitation(
                raw_text=normalized_text[start:end].strip(),
                case_name=f'{antecedent}, supra',
                pin_cite=pin,
                source_start=start,
            )))
            continue

        if isinstance(citation, (FullLawCitation, FullJournalCitation)):
            start, end = citation.full_span()
            raw_text = normalized_text[start:end].strip()
            groups = citation.groups
            volume = _optional_int(groups.get('title') or groups.get('chapter') or groups.get('volume'))
            records.append((start, end, ParsedCitation(
                raw_text=raw_text,
                case_name=raw_text,
                reporter=groups.get('reporter'),
                volume=volume,
                year=_optional_int(citation.metadata.year),
                source_start=start,
            )))

    for group in case_groups:
        primary: FullCaseCitation = group['citations'][0]
        start, end = group['start'], group['end']
        for opener, closer in (('[', ']'), ('(', ')')):
            if (
                normalized_text[start:end].count(opener) > normalized_text[start:end].count(closer)
                and end < len(normalized_text)
                and normalized_text[end] == closer
            ):
                end += 1
        raw_text = normalized_text[start:end].strip()
        year, court = _year_and_court(raw_text, primary.metadata.year)
        pin = (primary.metadata.pin_cite or '').removeprefix('at ').strip() or None
        if pin and year and pin == str(year):
            pin = None
        records.append((start, end, ParsedCitation(
            raw_text=raw_text,
            case_name=group['name'],
            reporter=primary.groups.get('reporter'),
            volume=_optional_int(primary.groups.get('volume')),
            page=_optional_int(primary.groups.get('page')),
            year=year,
            court=court,
            pin_cite=pin,
            source_start=start,
        )))

    # Add fallback results only when they do not describe the same text span.
    for start, end, parsed in _legacy_citations(normalized_text):
        if any(start < existing_end and end > existing_start for existing_start, existing_end, _ in records):
            continue
        records.append((start, end, parsed))

    # Do not deduplicate by text: the same authority can be cited more than once.
    return [parsed for _, _, parsed in sorted(records, key=lambda item: (item[0], item[1]))]


def extract_context_window(
    text: str,
    citation_raw: str,
    window_chars: int = 200,
    citation_start: Optional[int] = None,
) -> dict:
    """Extract the surrounding text context for a citation."""
    normalized_text = _normalize_extraction_text(text)
    normalized_citation = _normalize_extraction_text(citation_raw)
    idx = citation_start if citation_start is not None else -1
    if idx < 0 or normalized_text[idx:idx + len(normalized_citation)] != normalized_citation:
        idx = normalized_text.find(normalized_citation)
    if idx == -1:
        return {"excerpt": None, "argument_context": None}

    start = max(0, idx - window_chars)
    end = min(len(normalized_text), idx + len(normalized_citation) + window_chars)

    excerpt = normalized_text[start:end].strip()
    # Clean up whitespace
    excerpt = re.sub(r'\s+', ' ', excerpt)

    # Try to identify the sentence containing the citation
    sentences = re.split(
        r'(?<!v\.)(?<!Fed\.)(?<!R\.)(?<!Civ\.)(?<!Crim\.)(?<!U\.S\.)(?<=[.!?])\s+(?=[A-Z])',
        excerpt,
    )
    citation_sentence = None
    for s in sentences:
        if normalized_citation in s:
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
