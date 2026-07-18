import unittest
from pathlib import Path

from app.services.citation_parser import extract_citations, extract_context_window


class CitationParserTests(unittest.TestCase):
    def test_sample_document_names_and_source_order(self):
        sample_path = Path(__file__).resolve().parents[1] / "test_document.txt"
        citations = extract_citations(sample_path.read_text(encoding="utf-8"))

        self.assertEqual(
            [citation.case_name for citation in citations],
            [
                "Roe v. Wade",
                "Miranda v. Arizona",
                "Brown v. Board of Educ.",
                "Citizens United v. FEC",
                "Burwell v. Hobby Lobby",
                "Fed. R. Civ. P. 12(b)(6)",
                "42 U.S.C. § 1983",
            ],
        )

        roe_context = extract_context_window(
            sample_path.read_text(encoding="utf-8"),
            citations[0].raw_text,
        )
        miranda_context = extract_context_window(
            sample_path.read_text(encoding="utf-8"),
            citations[1].raw_text,
        )
        self.assertEqual("See Roe v. Wade, 410 U.S. 113 (1973).", roe_context["excerpt"])
        self.assertEqual("Miranda v. Arizona, 384 U.S. 436 1966.", miranda_context["excerpt"])


if __name__ == "__main__":
    unittest.main()
