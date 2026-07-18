"""LLM-based citation support checker.

Evaluates whether a cited case actually supports the argument it's attached to
by sending the paragraph context and case metadata to an LLM endpoint.
"""
import json
import logging
from typing import List, Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


# Prompt template sent to the LLM
SUPPORT_CHECK_PROMPT = """You are a legal citation reviewer. Your job is to evaluate whether a cited case actually supports the legal argument it is attached to in a document.

You will receive:
1. The ARGUMENT CONTEXT — the paragraph from the document containing the citation
2. The CITATION DETAILS — information about the case being cited
3. OPTIONAL CASE EXCERPTS — text from the cited case itself (if available)

Evaluate the citation and return ONLY a JSON object with this structure:
{{
  "support_level": "supported" | "weak" | "misleading",
  "confidence": <integer 0-100>,
  "explanation": "<short plain-language explanation>"
}}

Definitions:
- "supported": The case clearly supports the proposition or argument being made. The citation is used appropriately.
- "weak": The case is tangentially related, provides only marginal support, or the connection to the argument is unclear. The citation isn't wrong but isn't strong either.
- "misleading": The case does NOT actually support the argument, is being cited for a proposition it doesn't hold, contradicts the argument, or has been significantly distinguished/limited by later precedent.

Guidelines:
- If no case excerpts are available, judge based on the case name, year, court, and reporter information you have in your training data. If you don't recognize the case, rate it as "weak" with lower confidence.
- If the case is well-known, use your knowledge of its actual holding.
- Be specific in your explanation — mention WHY the case supports or doesn't support the argument.
- Confidence should reflect how sure you are: high for well-known cases where you know the holding, lower for obscure cases.
- Keep the explanation to 1-3 sentences in plain language (no legalese).

Return ONLY the JSON object, with no other text.

---
ARGUMENT CONTEXT:
{argument_context}

CITATION DETAILS:
{citation_details}

CASE EXCERPTS:
{case_excerpts}
"""


async def check_citation_support(
    argument_context: str,
    citation_details: dict,
    case_excerpts: Optional[List[str]] = None,
) -> dict:
    """
    Send a citation's context to the LLM for support evaluation.

    Args:
        argument_context: The paragraph of the document containing the citation.
        citation_details: Dict with keys like case_name, year, court, reporter,
                          volume, page, raw_text.
        case_excerpts: Optional list of text excerpts from the cited case itself.

    Returns:
        Dict with keys: support_level, confidence, explanation
    """
    if not settings.LLM_API_KEY.strip():
        return {
            "support_level": "weak",
            "confidence": 0,
            "explanation": "Argument support analysis is unavailable until an LLM API key is configured.",
        }

    # Build the prompt
    citation_str = json.dumps(citation_details, indent=2)

    if case_excerpts:
        excerpts_str = "\n".join(f"- {excerpt}" for excerpt in case_excerpts)
    else:
        excerpts_str = "(No case excerpts available — judge based on citation details alone.)"

    prompt = SUPPORT_CHECK_PROMPT.format(
        argument_context=argument_context,
        citation_details=citation_str,
        case_excerpts=excerpts_str,
    )

    # Call the LLM endpoint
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
                        {"role": "system", "content": "You are a precise legal citation reviewer. You always return valid JSON."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 2400,
                },
            )
            response.raise_for_status()
            result = response.json()

    except httpx.TimeoutException:
        logger.error("LLM request timed out for citation: %s", citation_details.get("case_name"))
        return {
            "support_level": "weak",
            "confidence": 50,
            "explanation": "The support check timed out; unable to evaluate this citation.",
        }
    except httpx.HTTPStatusError as e:
        logger.error("LLM HTTP error: %s — %s", e.response.status_code, e.response.text)
        return {
            "support_level": "weak",
            "confidence": 50,
            "explanation": "The support check encountered an error; unable to evaluate this citation.",
        }
    except Exception as e:
        logger.error("LLM request failed: %s", e)
        return {
            "support_level": "weak",
            "confidence": 50,
            "explanation": "The support check encountered an error; unable to evaluate this citation.",
        }

    # Parse the LLM response
    try:
        raw = result["choices"][0]["message"]["content"]
        logger.info("LLM raw response: %r", raw)
        # LLMs often wrap JSON in markdown code fences or add surrounding prose.
        # Strip ```json ... ``` fences, then parse.
        cleaned = raw.strip()
        # Strip markdown code fences (```json ... ```)
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1]
            cleaned = cleaned.rsplit("```", 1)[0]
        cleaned = cleaned.strip()
        # LLMs often prepend chain-of-thought prose before the JSON.
        # Extract the JSON object by finding the first { and last }.
        brace_start = cleaned.rfind("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1:
            cleaned = cleaned[brace_start:brace_end + 1]
        logger.info("LLM cleaned response: %r", cleaned)
        parsed = json.loads(cleaned)
        logger.info("LLM parsed result: %r", parsed)
        return {
            "support_level": parsed.get("support_level", "weak"),
            "confidence": int(parsed.get("confidence", 50)),
            "explanation": parsed.get("explanation", "No explanation provided."),
        }
    except (KeyError, json.JSONDecodeError, ValueError) as e:
        logger.error("Failed to parse LLM response: %s — raw: %r", e, raw)
        return {
            "support_level": "weak",
            "confidence": 50,
            "explanation": "The support check returned an unexpected response; unable to evaluate this citation.",
        }


def build_citation_details(parsed_citation) -> dict:
    """Build a citation details dict from a ParsedCitation object."""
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
