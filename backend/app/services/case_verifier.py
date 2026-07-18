"""Case-existence verification via CourtListener citation-lookup API.

Sends batches of citations to CourtListener's API (which runs Eyecite
internally) and returns existence status for each citation. This is the
core anti-fabrication check: a citation cannot be "verified" if
CourtListener returns 404 (parses but not in database) or 400 (unknown
reporter).
"""
import asyncio
import logging
from dataclasses import dataclass, field
from typing import Dict, List, Optional

import httpx

from app.config import settings
from app.services.citation_parser import ParsedCitation

logger = logging.getLogger(__name__)

MAX_BATCH_SIZE = 200  # CourtListener cap is 250; stay safely under
RATE_LIMIT_RETRIES = 2
RATE_LIMIT_DELAY = 2.0  # seconds


@dataclass
class ExistenceResult:
    """Result of existence verification for one citation."""
    status: str  # verified | not_found | invalid_reporter | ambiguous | unable_to_verify | skipped
    citation_text: str = ""  # normalized citation from CourtListener
    cluster: Optional[dict] = None  # first matched cluster (case data)
    cluster_count: int = 0  # total clusters returned (useful for ambiguous)


@dataclass
class RawCitationResult:
    """A citation found by CourtListener in raw document text (not our regex)."""
    status: str  # verified | not_found | invalid_reporter | ambiguous | unable_to_verify
    raw_text: str  # the full citation context from the document
    citation_text: str  # normalized citation string from CourtListener (e.g. "999 F.9d 1")
    case_name: str  # extracted case name from cluster (e.g. "Smith v. Jones")
    cluster: Optional[dict] = None


async def verify_citations_exist(citations: List[ParsedCitation]) -> List[ExistenceResult]:
    """
    Verify whether citations actually exist in CourtListener's database.

    Takes all parsed citations, separates case citations (with reporter/volume/page)
    from statutes/rules, and sends case citations as batches to the
    citation-lookup endpoint.

    Returns a list of ExistenceResult, one per citation, in the SAME ORDER
    as the input list. Non-case citations get status="skipped".
    """
    results: list = [None] * len(citations)

    # Separate case citations from statutes/rules
    case_indices = []
    case_citations = []
    for i, c in enumerate(citations):
        if c.reporter is not None and c.volume is not None and c.page is not None:
            case_indices.append(i)
            case_citations.append(c)
        else:
            # Statutes, rules, etc. — not checked against CourtListener
            results[i] = ExistenceResult(status="skipped")

    if not case_citations:
        logger.info("No case citations to verify via CourtListener")
        return results

    if not settings.COURTLISTENER_API_TOKEN.strip():
        logger.info("CourtListener verification skipped because no API token is configured")
        for case_index in case_indices:
            results[case_index] = ExistenceResult(status="unable_to_verify")
        return results

    # Build clean citation strings for CourtListener.
    # raw_text often contains full sentences from the regex match — sending
    # those confuses Eyecite (which may find a different count of citations).
    # Construct clean "Case v. Party, Vol Rep. Page (Year)" strings instead.
    def _build_clean_citation(c: ParsedCitation) -> str:
        import re
        name = re.sub(
            r"^(See|But see|Cf\.|Accord|Compare|But compare|E\.g\.)\s+",
            "",
            c.case_name,
        ).strip()
        base = f"{name}, {c.volume} {c.reporter} {c.page}"
        if c.year:
            base += f" ({c.year})"
        return base

    citation_texts = [_build_clean_citation(c) for c in case_citations]
    logger.info("Sending %d clean citations to CourtListener: %s",
                len(citation_texts), citation_texts[:3])

    for batch_start in range(0, len(citation_texts), MAX_BATCH_SIZE):
        batch = citation_texts[batch_start:batch_start + MAX_BATCH_SIZE]
        batch_text = "\n\n".join(batch)

        api_results = await _query_courtlistener(batch_text)

        # Match by order: Eyecite processes citations in text order,
        # so the nth result corresponds to the nth citation we sent.
        # NOTE: Do NOT filter by type — the CourtListener citation-lookup API
        # returns one result per citation found (including pin cites), but since
        # we send clean "Case, Vol Rep Page (Year)" strings, each should resolve
        # to exactly one volume_and_page result. Filter out pin_cite/paragraph
        # results to stay 1:1 with our input.
        # Iterate the full results list; only advance the citation counter
        # for items that pass the status filter. This preserves the correct
        # 1:1 mapping even when CourtListener returns extra results (pin_cite,
        # paragraph) that we need to skip.
        cit_idx = 0
        for item in api_results:
            if item.get("status") not in (200, 404, 400, 300):
                continue
            case_idx = batch_start + cit_idx
            if case_idx < len(case_citations):
                original_idx = case_indices[case_idx]
                results[original_idx] = _build_existence_result(item)
                cit_idx += 1

    # Mark any unmatched case citations as unable_to_verify
    for i in range(len(results)):
        if results[i] is None:
            results[i] = ExistenceResult(status="unable_to_verify")

    # Log summary
    verified = sum(1 for r in results if r.status == "verified")
    not_found = sum(1 for r in results if r.status == "not_found")
    skipped = sum(1 for r in results if r.status == "skipped")
    logger.info(
        "CourtListener verification complete: %d verified, %d not_found, %d skipped, %d total",
        verified, not_found, skipped, len(results),
    )

    return results


def _build_existence_result(item: dict) -> ExistenceResult:
    """Convert a single CourtListener API response item to an ExistenceResult."""
    status_code = item.get("status", 0)
    clusters = item.get("clusters", [])
    citation_text = item.get("citation", "")

    if status_code == 200:
        return ExistenceResult(
            status="verified",
            citation_text=citation_text,
            cluster=clusters[0] if clusters else None,
            cluster_count=len(clusters),
        )
    elif status_code == 404:
        return ExistenceResult(
            status="not_found",
            citation_text=citation_text,
        )
    elif status_code == 400:
        return ExistenceResult(
            status="invalid_reporter",
            citation_text=citation_text,
        )
    elif status_code == 300:
        return ExistenceResult(
            status="ambiguous",
            citation_text=citation_text,
            cluster=clusters[0] if clusters else None,
            cluster_count=len(clusters),
        )
    else:
        logger.warning("Unknown CourtListener status %d for: %s", status_code, citation_text)
        return ExistenceResult(
            status="unable_to_verify",
            citation_text=citation_text,
        )


async def verify_document_text(
    document_text: str, known_citation_texts: set
) -> List[RawCitationResult]:
    """
    Send the full document text to CourtListener's citation-lookup endpoint
    to catch citation-shaped text that our local regex missed (e.g., fake
    reporters like 'F.9d').

    Returns a list of RawCitationResult for citations found by Eyecite but
    NOT in the `known_citation_texts` set (i.e., our regex already found them).
    """
    if not document_text or not known_citation_texts or not settings.COURTLISTENER_API_TOKEN.strip():
        return []

    # Send the full document text to CourtListener (up to 250 citations per call)
    api_results = await _query_courtlistener(document_text)

    if not api_results:
        logger.info("CourtListener returned no results for full document text")
        return []

    orphans = []
    for item in api_results:
        status_code = item.get("status", 0)

        # NOTE: CourtListener citation-lookup API returns type="" (empty), not "volume_and_page".
        # We filter by status code instead — only process results with meaningful status.
        if status_code not in (200, 404, 400, 300):
            continue

        citation_key = item.get("citation", "")
        if not citation_key:
            continue

        # Skip if this citation was already found by our regex
        if citation_key in known_citation_texts:
            continue

        # This is an orphan — CourtListener found it, our regex didn't
        existence_status = _status_code_to_existence(status_code)

        # Extract case name from cluster if available
        clusters = item.get("clusters", [])
        cluster = clusters[0] if clusters else None
        case_name = cluster.get("case_name", "Unknown") if cluster else "Unknown"

        # Try to find the raw text around this citation in the document
        # (simple substring match — good enough for surfacing the finding)
        raw_context = ""
        for match_cite in [citation_key]:
            idx = document_text.find(match_cite)
            if idx != -1:
                start = max(0, idx - 80)
                end = min(len(document_text), idx + len(match_cite) + 80)
                raw_context = document_text[start:end]
                break

        orphans.append(RawCitationResult(
            status=existence_status,
            raw_text=raw_context,
            citation_text=citation_key,
            case_name=case_name,
            cluster=cluster,
        ))

    if orphans:
        logger.info(
            "Found %d orphan citations via full-text CourtListener check", len(orphans)
        )
        for o in orphans:
            logger.info(
                "  Orphan: status=%s, citation=%s, case=%s",
                o.status, o.citation_text, o.case_name,
            )

    return orphans


def _status_code_to_existence(status_code: int) -> str:
    """Map a CourtListener HTTP status code to an existence status string."""
    mapping = {
        200: "verified",
        404: "not_found",
        400: "invalid_reporter",
        300: "ambiguous",
    }
    return mapping.get(status_code, "unable_to_verify")


async def _query_courtlistener(text: str, attempt: int = 0) -> list:
    """
    Send text to CourtListener citation-lookup API.

    Returns the raw JSON array from the API. On persistent 429, returns
    an empty list (caller handles this by marking citations unable_to_verify).
    """
    api_url = f"{settings.COURTLISTENER_API_BASE}citation-lookup/"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                api_url,
                headers={
                    "Authorization": f"Token {settings.COURTLISTENER_API_TOKEN}",
                },
                data={"text": text},  # form-encoded body
            )
            response.raise_for_status()
            return response.json()

    except httpx.HTTPStatusError as e:
        if e.response.status_code == 429:
            if attempt < RATE_LIMIT_RETRIES:
                delay = RATE_LIMIT_DELAY * (2 ** attempt)
                logger.warning(
                    "CourtListener rate limited (429). Retrying in %.0fs (attempt %d/%d)",
                    delay, attempt + 1, RATE_LIMIT_RETRIES,
                )
                await asyncio.sleep(delay)
                return await _query_courtlistener(text, attempt + 1)
            else:
                logger.error(
                    "CourtListener rate limited after %d retries. Citations will be marked unable_to_verify.",
                    RATE_LIMIT_RETRIES,
                )
                return []
        else:
            logger.error(
                "CourtListener API HTTP error: %d — %s",
                e.response.status_code,
                e.response.text[:500],
            )
            return []

    except httpx.TimeoutException:
        logger.error("CourtListener API request timed out")
        return []

    except Exception as e:
        logger.error("CourtListener API request failed: %s", e)
        return []
