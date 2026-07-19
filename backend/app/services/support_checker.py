"""Evidence-constrained LLM review for cited authorities."""

import json
import logging
import re
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

ALLOWED_CATEGORIES = {
    "Citation Support",
    "Parenthetical Accuracy",
    "Quotation Verification",
}

REVIEW_PROMPT = """You assist a lawyer reviewing legal writing. You do not decide correctness.
Compare DOCUMENT TEXT only with the supplied AUTHORITY TEXT. Never use memory or outside facts.
Return JSON only. If no portion warrants closer human review, return {{"candidate": null}}.
Otherwise return:
{{"candidate": {{"category": one of CATEGORY OPTIONS, "concern": "cautious one-sentence description using may/appears", "explanation": "plain-language reason", "supporting_quote": "verbatim quote copied from AUTHORITY TEXT", "confidence": integer 0-100, "suggested_action": "specific human review step"}}}}

The supporting_quote must be copied exactly from AUTHORITY TEXT. A formatting preference alone is not a Review Candidate.
This research prototype is limited to citation support, parenthetical accuracy, and quotation verification. Do not infer missing or stronger authority and do not evaluate an argument beyond the supplied citation and source text.

CATEGORY OPTIONS:
{categories}

CITATION:
{citation_details}

DOCUMENT TEXT:
{document_text}

AUTHORITY TEXT:
{authority_text}
"""


async def generate_review_candidate(
    document_text: str,
    citation_details: dict,
    authority_text: str,
) -> Optional[dict]:
    """Return a candidate only when source text and an LLM are both available."""
    if not authority_text.strip() or not settings.LLM_API_KEY.strip():
        return None

    prompt = REVIEW_PROMPT.format(
        categories=", ".join(sorted(ALLOWED_CATEGORIES)),
        citation_details=json.dumps(citation_details, indent=2),
        document_text=document_text[:5000],
        authority_text=_relevant_authority_text(authority_text, document_text),
    )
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
                        {"role": "system", "content": "Return valid JSON. Ground every statement in supplied evidence."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 900,
                },
            )
            response.raise_for_status()
            raw = response.json()["choices"][0]["message"]["content"].strip()
    except Exception as exc:
        logger.warning("Evidence review request failed: %s", exc)
        return None

    try:
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[-1].rsplit("```", 1)[0]
        start, end = raw.find("{"), raw.rfind("}")
        payload = json.loads(raw[start:end + 1])
        candidate = payload.get("candidate")
        if not candidate or candidate.get("category") not in ALLOWED_CATEGORIES:
            return None
        confidence = max(0, min(100, int(candidate.get("confidence", 50))))
        return {
            "category": candidate["category"],
            "concern": str(candidate.get("concern", "This passage may warrant closer review.")),
            "explanation": str(candidate.get("explanation", "The cited authority may be narrower than the document text.")),
            "supporting_quote": str(candidate.get("supporting_quote", "")).strip(),
            "confidence": confidence,
            "suggested_action": str(candidate.get("suggested_action", "Compare the document text with the cited authority.")),
        }
    except (KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
        logger.warning("Could not parse evidence review response: %s", exc)
        return None


def _relevant_authority_text(authority_text: str, document_text: str) -> str:
    """Prefer source passages lexically related to the cited proposition."""
    query_terms = {
        word.lower()
        for word in re.findall(r"[A-Za-z]{4,}", document_text)
        if word.lower() not in {"that", "this", "with", "from", "have", "were", "which", "court"}
    }
    sentences = [
        sentence.strip()
        for sentence in re.split(r"(?<=[.!?])\s+", authority_text)
        if 30 <= len(sentence.strip()) <= 1200
    ]
    ranked = sorted(
        sentences,
        key=lambda sentence: len(
            query_terms.intersection(word.lower() for word in re.findall(r"[A-Za-z]{4,}", sentence))
        ),
        reverse=True,
    )
    selected = "\n\n".join(ranked[:24])
    return (selected or authority_text)[:30000]


def build_citation_details(parsed_citation) -> dict:
    return {
        "case_name": parsed_citation.case_name,
        "raw_text": parsed_citation.raw_text,
        "reporter": parsed_citation.reporter,
        "volume": parsed_citation.volume,
        "page": parsed_citation.page,
        "year": parsed_citation.year,
        "court": parsed_citation.court,
        "pin_cite": parsed_citation.pin_cite,
    }
