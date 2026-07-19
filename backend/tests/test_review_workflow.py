import asyncio
import unittest
from io import BytesIO
from unittest.mock import patch

from fastapi import HTTPException, UploadFile

from app.routers.documents import upload_document
from app.schemas import AnalysisResponse, ExtractionSummary, ReviewCandidateResponse
from app.services.authority_retriever import quote_appears_in_authority
from app.services.document_structure import extract_document_structure
from app.services.support_checker import (
    ALLOWED_CATEGORIES,
    REVIEW_PROMPT,
    _relevant_authority_text,
    generate_review_candidate,
)
from app.utils.export import generate_json_report, generate_markdown_report


class ReviewWorkflowTests(unittest.TestCase):
    def test_upload_requires_public_or_redacted_confirmation(self):
        upload = UploadFile(file=BytesIO(b"Synthetic legal text"), filename="synthetic.txt")
        with self.assertRaises(HTTPException) as context:
            asyncio.run(upload_document(
                file=upload,
                document_is_public_or_redacted=False,
                db=None,
            ))
        self.assertEqual(context.exception.status_code, 400)
        self.assertIn("public, synthetic, or adequately redacted", context.exception.detail)

    def test_document_structure_is_reported_without_legal_judgment(self):
        text = """I. ARGUMENT
The Court held that review is required. Smith v. Jones, 123 U.S. 456 (1999).
The opinion states \"review remains a human decision\" (explaining the limit).
1 Footnote text.
"""
        summary = extract_document_structure(text, citation_count=1)
        self.assertEqual(summary["citations"], 1)
        self.assertEqual(summary["quotations"], 1)
        self.assertGreaterEqual(summary["parentheticals"], 1)
        self.assertGreaterEqual(summary["legal_propositions"], 1)
        self.assertGreaterEqual(summary["headings"], 1)

    def test_evidence_quote_must_appear_in_authority(self):
        authority = "The exception applies only where probable cause supports a vehicle search."
        self.assertTrue(quote_appears_in_authority("exception applies only where probable cause", authority))
        self.assertFalse(quote_appears_in_authority("residential searches are always permitted", authority))

    def test_llm_prompt_formats_and_limits_categories(self):
        formatted = REVIEW_PROMPT.format(
            categories=", ".join(sorted(ALLOWED_CATEGORIES)),
            citation_details="{}",
            document_text="Document text",
            authority_text="Authority text",
        )
        self.assertIn('{"candidate": null}', formatted)
        self.assertEqual(
            ALLOWED_CATEGORIES,
            {"Citation Support", "Parenthetical Accuracy", "Quotation Verification"},
        )
        self.assertNotIn("Missing Authority", formatted)

    def test_relevant_authority_passage_is_not_lost_to_front_truncation(self):
        authority = ("Unrelated procedural background. " * 3000) + "Automobile searches require probable cause."
        excerpt = _relevant_authority_text(authority, "The rule applies to automobile searches.")
        self.assertIn("Automobile searches require probable cause", excerpt)

    def test_evidence_candidate_response_is_parsed(self):
        class FakeResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {
                    "choices": [{"message": {"content": '{"candidate":{"category":"Citation Support","concern":"This may be narrower.","explanation":"The source is limited.","supporting_quote":"Only vehicle searches are addressed.","confidence":88,"suggested_action":"Compare the scope."}}'}}]
                }

        class FakeClient:
            async def __aenter__(self):
                return self

            async def __aexit__(self, *_args):
                return None

            async def post(self, *_args, **_kwargs):
                return FakeResponse()

        with patch("app.services.support_checker.settings.LLM_API_KEY", "test-key"), patch(
            "app.services.support_checker.httpx.AsyncClient", return_value=FakeClient()
        ):
            result = asyncio.run(generate_review_candidate(
                "The rule applies to all property.",
                {"case_name": "Smith v. Jones"},
                "Only vehicle searches are addressed.",
            ))
        self.assertIsNotNone(result)
        self.assertEqual(result["category"], "Citation Support")
        self.assertEqual(result["confidence"], 88)

    def test_export_has_no_score_or_automated_conclusion(self):
        candidate = ReviewCandidateResponse(
            id="candidate-1",
            category="Citation Support",
            document_text="The case applies to all property.",
            concern="This statement may be broader than the authority.",
            explanation="The authority discusses vehicles.",
            supporting_quote="The exception applies to an automobile.",
            authority_name="Smith v. Jones",
            confidence=91,
            suggested_action="Compare the stated rule with the opinion.",
            status="pending",
        )
        analysis = AnalysisResponse(
            document_id="doc-1",
            document_name="brief.txt",
            review_confidence="High",
            citations_reviewed=1,
            case_authorities_detected=1,
            authorities_retrieved=1,
            authority_coverage_percent=100,
            review_candidates=1,
            category_counts={"Citation Support": 1},
            candidate_status_counts={"pending": 1, "accepted": 0, "dismissed": 0, "team_review": 0},
            extraction_summary=ExtractionSummary(citations=1),
            authority_review_status="Evidence-backed review complete.",
            scope_notice="Published case authorities and three prototype review types only.",
            candidates=[candidate],
            citations=[],
        )
        report = generate_markdown_report(analysis, "brief.txt")
        self.assertNotIn("Overall Score", report)
        self.assertNotIn("/100", report)
        self.assertIn("Review Candidate #1", report)
        self.assertIn("suggestions", report.lower())
        self.assertIn("100% evidence coverage", report)
        self.assertNotIn("time saved", report.lower())

        json_report = generate_json_report(analysis, "brief.txt")
        self.assertIn('"candidate_status_counts"', json_report)
        self.assertIn('"authority_coverage_percent": 100', json_report)


if __name__ == "__main__":
    unittest.main()
