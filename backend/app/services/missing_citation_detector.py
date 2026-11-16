"""Missing-citation detection service.

Scans document text for sentences that make legal/factual assertions but
lack a nearby citation. Uses an LLM to classify whether each uncited
sentence would normally require supporting authority in a legal brief.
"""
import json
import logging
import re
from typing import List

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class MissingCitationFlag:
    """A sentence flagged as needing a citation."""

    def __init__(self, text: str, char_start: int, reason: str):
        self.text = text.strip()
        self.char_start = char_start
        self.reason = reason.strip()


MISSING_CITATION_PROMPT = """You are reviewing a legal document for missing citations.
Your job is to determine whether the following sentence makes a legal or factual
assertion that would normally need a citation in a legal brief.

SENTENCE:
{sentence}

Return ONLY a JSON object with this structure:
{{
  "should_flag": true | false,
  "reason": "<one-sentence explanation>"
}}

GUIDELINES:
- FLAG sentences that assert: legal rules, case holdings, statutory interpretations,
  factual claims presented as established, procedural standards, or quantitative claims
  (statistics, percentages, dollar amounts).
- SKIP: introductory/concluding statements, transitions, headings, definitions of
  common terms, pure procedural language ("we respectfully submit"), rhetorical
  questions, quoted material with its own attribution, case name lists, and
  procedural posture descriptions that don't assert substantive law.
- If the sentence is just setting up a point or concluding without asserting a
  specific legal proposition, return should_flag: false.

Return ONLY the JSON object, with no other text."""


def _find_citation_spans(text: str, citation_raw_texts: List[str]) -> List[tuple]:
    """Return (start, end) character spans for each citation occurrence in the text."""
    spans = []
    for raw in citation_raw_texts:
        parts = re.split(r'\s+', raw.strip())
        if not parts or not parts[0]:
            continue
        flexible_whitespace = r'\s+'.join(re.escape(part) for part in parts)
        spans.extend(match.span() for match in re.finditer(flexible_whitespace, text))
    return spans


def _split_sentences(text: str) -> List[tuple]:
    """Split text into sentences, returning (sentence_text, char_start) pairs."""
    raw = re.finditer(r'[^.!?]+[.!?]+', text)
    return [(m.group(0).strip(), m.start()) for m in raw if m.group(0).strip()]


def _sentence_has_nearby_citation(
    sent_start: int,
    sent_end: int,
    citation_spans: List[tuple],
    nearby_window_chars: int = 150,
) -> bool:
    """Check whether a citation falls inside or near the sentence."""
    extended_start = max(0, sent_start - nearby_window_chars)
    extended_end = sent_end + nearby_window_chars
    for c_start, c_end in citation_spans:
        if extended_start <= c_start <= extended_end:
            return True
    return False


def filter_uncited_sentences(
    text: str,
    citation_raw_texts: List[str],
    nearby_window_chars: int = 150,
) -> List[tuple]:
    """Return (sentence, char_start) for sentences without a nearby citation."""
    spans = _find_citation_spans(text, citation_raw_texts)
    sentences = _split_sentences(text)

    uncited = []
    for sent_text, sent_start in sentences:
        sent_end = sent_start + len(sent_text)
        if not _sentence_has_nearby_citation(sent_start, sent_end, spans, nearby_window_chars):
            uncited.append((sent_text, sent_start))

    logger.info("Found %d uncited sentences out of %d total", len(uncited), len(sentences))
    return uncited


async def check_sentence_needs_citation(sentence: str) -> dict:
    """
    Ask the LLM whether a sentence makes a legal/factual assertion needing citation.

    Returns dict with keys: should_flag (bool), reason (str).
    """
    prompt = MISSING_CITATION_PROMPT.format(sentence=sentence)

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{settings.LLM_API_BASE}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.LLM_MODEL,
                    "messages": [
                        {"role": "system", "content": "You are a legal citation reviewer. You always return valid JSON."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 2400,
                },
            )
            response.raise_for_status()
            result = response.json()
    except httpx.TimeoutException:
        logger.error("LLM timeout checking sentence: %s", sentence[:80])
        return {"should_flag": False, "reason": "Check timed out"}
    except httpx.HTTPStatusError as e:
        logger.error("LLM HTTP error: %s — %s", e.response.status_code, e.response.text)
        return {"should_flag": False, "reason": "API error during check"}
    except Exception as e:
        logger.error("LLM request failed: %s", e)
        return {"should_flag": False, "reason": "API error during check"}

    # Parse response — reasoning model outputs chain-of-thought before JSON
    try:
        raw = result["choices"][0]["message"]["content"]
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1]
            cleaned = cleaned.rsplit("```", 1)[0]
        cleaned = cleaned.strip()
        brace_start = cleaned.rfind("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1:
            cleaned = cleaned[brace_start:brace_end + 1]
        parsed = json.loads(cleaned)
        return {
            "should_flag": bool(parsed.get("should_flag", False)),
            "reason": parsed.get("reason", "No explanation provided."),
        }
    except (KeyError, json.JSONDecodeError, ValueError) as e:
        logger.error("Failed to parse LLM response: %s", e)
        return {"should_flag": False, "reason": "Malformed response from LLM"}


async def detect_missing_citations(
    document_text: str,
    citation_raw_texts: List[str],
    max_checks: int = 30,
) -> List[MissingCitationFlag]:
    """
    Detect sentences in the document that likely need citations but don't have them.

    Args:
        document_text: Full extracted text of the document.
        citation_raw_texts: List of raw citation strings (from ParsedCitation.raw_text)
            that were extracted by the citation parser.
        max_checks: Maximum number of uncited sentences to send to the LLM.

    Returns:
        List of MissingCitationFlag objects for sentences that should be cited.
    """
    if not document_text or not settings.LLM_API_KEY.strip():
        return []

    # Find sentences with no nearby citation
    uncited = filter_uncited_sentences(document_text, citation_raw_texts)

    if not uncited:
        logger.info("No uncited sentences found")
        return []

    # Limit LLM calls to avoid runaway latency
    to_check = uncited[:max_checks]

    # Check each sentence via LLM (sequential to respect rate limits)
    flagged = []
    for idx, (sent, char_start) in enumerate(to_check):
        if idx > 0 and idx % 5 == 0:
            logger.info("Checked %d/%d uncited sentences so far", idx, len(to_check))

        result = await check_sentence_needs_citation(sent)
        if result["should_flag"]:
            flagged.append(MissingCitationFlag(
                text=sent,
                char_start=char_start,
                reason=result["reason"],
            ))

    logger.info("Flagged %d sentences as missing citations", len(flagged))
    return flagged
