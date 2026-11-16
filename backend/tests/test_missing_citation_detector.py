import unittest
from unittest.mock import AsyncMock, patch

from app.config import settings
from app.services.missing_citation_detector import (
    _find_citation_spans,
    detect_missing_citations,
)


class MissingCitationDetectorTests(unittest.IsolatedAsyncioTestCase):
    def test_citation_spans_tolerate_pdf_whitespace(self):
        text = "See Roe v.\nWade,\u00a0410 U.S. 113 (1973)."

        spans = _find_citation_spans(text, ["Roe v. Wade, 410 U.S. 113 (1973)"])

        self.assertEqual(len(spans), 1)
        self.assertEqual(text[spans[0][0]:spans[0][1]], "Roe v.\nWade,\u00a0410 U.S. 113 (1973)")

    async def test_missing_citation_scan_skips_network_without_llm_key(self):
        with patch.object(settings, "LLM_API_KEY", ""), patch(
            "app.services.missing_citation_detector.check_sentence_needs_citation",
            new_callable=AsyncMock,
        ) as check:
            result = await detect_missing_citations(
                "A legal proposition requires support.",
                [],
            )

        self.assertEqual(result, [])
        check.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()
