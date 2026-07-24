"""Existence verification must attach each CourtListener result to the right citation.

No network calls are made. _query_courtlistener is replaced with a stub that
returns canned API responses, including the cases where CourtListener returns
fewer or more results than we sent.
"""
import asyncio
import unittest

from app.config import settings
from app.services import case_verifier
from app.services.case_verifier import verify_citations_exist
from app.services.citation_parser import ParsedCitation


def _api_item(citation, status, case_name=None):
    """Build one CourtListener citation-lookup response item."""
    item = {
        "citation": citation,
        "normalized_citations": [citation],
        "status": status,
        "clusters": [],
    }
    if case_name:
        item["clusters"] = [{"case_name": case_name, "citations": [{}]}]
    return item


BROWN = _api_item("347 U.S. 483", 200, "Brown v. Board of Education")
ROE = _api_item("410 U.S. 113", 200, "Roe v. Wade")
MARBURY = _api_item("5 U.S. 137", 200, "Marbury v. Madison")

BROWN_CITE = ParsedCitation(
    raw_text="Brown v. Board of Education, 347 U.S. 483 (1954)",
    case_name="Brown v. Board of Education",
    reporter="U.S.", volume=347, page=483, year=1954,
)
FAKE_CITE = ParsedCitation(
    raw_text="Doe v. Roe, 999 F.9d 1 (2021)",
    case_name="Doe v. Roe",
    reporter="F.9d", volume=999, page=1, year=2021,
)
ROE_CITE = ParsedCitation(
    raw_text="Roe v. Wade, 410 U.S. 113 (1973)",
    case_name="Roe v. Wade",
    reporter="U.S.", volume=410, page=113, year=1973,
)
STATUTE_CITE = ParsedCitation(
    raw_text="42 U.S.C. § 1983",
    case_name="42 U.S.C. § 1983",
)


class ExistenceAlignmentTests(unittest.TestCase):
    def setUp(self):
        self._token = settings.COURTLISTENER_API_TOKEN
        self._real_query = case_verifier._query_courtlistener
        settings.COURTLISTENER_API_TOKEN = "test-token"

    def tearDown(self):
        settings.COURTLISTENER_API_TOKEN = self._token
        case_verifier._query_courtlistener = self._real_query

    def _verify(self, citations, api_results):
        async def fake_query(text, attempt=0):
            return api_results

        case_verifier._query_courtlistener = fake_query
        return asyncio.run(verify_citations_exist(citations))

    def _case_name(self, result):
        return (result.cluster or {}).get("case_name")

    def test_missing_result_does_not_shift_later_citations(self):
        """CourtListener returns nothing for the fabricated reporter."""
        results = self._verify([BROWN_CITE, FAKE_CITE, ROE_CITE], [BROWN, ROE])

        self.assertEqual(results[0].status, "verified")
        self.assertEqual(self._case_name(results[0]), "Brown v. Board of Education")

        self.assertEqual(results[1].status, "unable_to_verify")
        self.assertIsNone(results[1].cluster)

        self.assertEqual(results[2].status, "verified")
        self.assertEqual(self._case_name(results[2]), "Roe v. Wade")

    def test_extra_result_does_not_shift_later_citations(self):
        """CourtListener returns an extra citation we never sent."""
        results = self._verify([BROWN_CITE, ROE_CITE], [BROWN, MARBURY, ROE])

        self.assertEqual(self._case_name(results[0]), "Brown v. Board of Education")
        self.assertEqual(self._case_name(results[1]), "Roe v. Wade")

    def test_not_found_status_is_preserved(self):
        """A citation that parses but is absent from the database is not_found."""
        results = self._verify(
            [BROWN_CITE, ROE_CITE],
            [BROWN, _api_item("410 U.S. 113", 404)],
        )

        self.assertEqual(results[0].status, "verified")
        self.assertEqual(results[1].status, "not_found")

    def test_statutes_are_skipped_without_breaking_alignment(self):
        """Non-case citations must not consume a CourtListener result slot."""
        results = self._verify([STATUTE_CITE, BROWN_CITE, ROE_CITE], [BROWN, ROE])

        self.assertEqual(results[0].status, "skipped")
        self.assertEqual(self._case_name(results[1]), "Brown v. Board of Education")
        self.assertEqual(self._case_name(results[2]), "Roe v. Wade")

    def test_no_token_marks_case_citations_unable_to_verify(self):
        settings.COURTLISTENER_API_TOKEN = ""
        results = self._verify([STATUTE_CITE, BROWN_CITE], [BROWN])

        self.assertEqual(results[0].status, "skipped")
        self.assertEqual(results[1].status, "unable_to_verify")


if __name__ == "__main__":
    unittest.main()
