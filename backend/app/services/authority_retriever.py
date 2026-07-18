"""Retrieve the text of a cited authority for evidence-backed review."""

import html
import logging
import re
from dataclasses import dataclass
from html.parser import HTMLParser
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class _TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


@dataclass
class AuthorityMaterial:
    name: str
    text: str
    source_url: Optional[str]


def _plain_text(value: str) -> str:
    parser = _TextExtractor()
    parser.feed(value)
    return re.sub(r"\s+", " ", html.unescape(" ".join(parser.parts))).strip()


def _api_url(reference: object) -> Optional[str]:
    if isinstance(reference, int):
        return f"{settings.COURTLISTENER_API_BASE}opinions/{reference}/"
    if isinstance(reference, dict):
        reference = reference.get("resource_uri") or reference.get("absolute_url") or reference.get("id")
    if not reference:
        return None
    value = str(reference)
    if value.isdigit():
        return f"{settings.COURTLISTENER_API_BASE}opinions/{value}/"
    if value.startswith("http"):
        return value
    if value.startswith("/api/"):
        return f"https://www.courtlistener.com{value}"
    return None


async def retrieve_authority(cluster: Optional[dict]) -> Optional[AuthorityMaterial]:
    """Fetch opinion text referenced by a citation-lookup cluster."""
    if not cluster or not settings.COURTLISTENER_API_TOKEN.strip():
        return None

    references = cluster.get("sub_opinions") or cluster.get("opinions") or []
    if not isinstance(references, list):
        references = [references]

    headers = {"Authorization": f"Token {settings.COURTLISTENER_API_TOKEN}"}
    texts: list[str] = []
    try:
        async with httpx.AsyncClient(timeout=30.0, headers=headers) as client:
            for reference in references[:3]:
                url = _api_url(reference)
                if not url:
                    continue
                response = await client.get(url)
                response.raise_for_status()
                opinion = response.json()
                raw = (
                    opinion.get("html_with_citations")
                    or opinion.get("html")
                    or opinion.get("html_lawbox")
                    or opinion.get("plain_text")
                    or ""
                )
                if raw:
                    texts.append(_plain_text(raw) if "<" in raw else re.sub(r"\s+", " ", raw).strip())
    except Exception as exc:
        logger.warning("Authority retrieval failed for %s: %s", cluster.get("case_name"), exc)
        return None

    combined = "\n\n".join(text for text in texts if text)
    if not combined:
        return None

    absolute_url = cluster.get("absolute_url")
    source_url = None
    if absolute_url:
        source_url = absolute_url if str(absolute_url).startswith("http") else f"https://www.courtlistener.com{absolute_url}"

    return AuthorityMaterial(
        name=cluster.get("case_name") or cluster.get("case_name_short") or "Cited authority",
        text=combined,
        source_url=source_url,
    )


def best_evidence_sentence(authority_text: str, document_text: str) -> str:
    """Select an actual authority sentence using simple lexical overlap."""
    query_terms = {
        word.lower()
        for word in re.findall(r"[A-Za-z]{4,}", document_text)
        if word.lower() not in {"that", "this", "with", "from", "have", "were", "which", "court"}
    }
    sentences = [
        sentence.strip()
        for sentence in re.split(r"(?<=[.!?])\s+", authority_text)
        if 35 <= len(sentence.strip()) <= 700
    ]
    if not sentences:
        return authority_text[:600].strip()
    return max(
        sentences,
        key=lambda sentence: len(query_terms.intersection(word.lower() for word in re.findall(r"[A-Za-z]{4,}", sentence))),
    )


def quote_appears_in_authority(quote: str, authority_text: str) -> bool:
    normalize = lambda value: re.sub(r"\W+", " ", value).lower().strip()
    return bool(quote) and normalize(quote) in normalize(authority_text)
