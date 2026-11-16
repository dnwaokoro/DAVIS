import unittest
from pathlib import Path

from app.services.citation_parser import extract_citations, extract_context_window


class CitationParserTests(unittest.TestCase):
    def test_sample_brief_parallel_year_first_and_comma_less_citations(self):
        sample_text = (
            "Rael\u00a0v.\u00a0Cadena,\u00a093\u00a0N.M.\u00a0684,\u00a0604\u00a0P.2d\u00a0822\u00a0(Ct.\u00a0App.\u00a01979). "
            "Aguilar\u00a0v.\u00a0Atlantic\u00a0Richfield\u00a0Co.\u00a0(2001)\u00a025\u00a0Cal.4th\u00a0826\u00a0"
            "[107\u00a0Cal.Rptr.2d\u00a0841]. The court also cited "
            "Maple\u00a0Flooring\u00a0Mfrs.\u00a0v.\u00a0U.S.\u00a0268\u00a0U.S.\u00a0563."
        )

        citations = extract_citations(sample_text)

        self.assertEqual(
            [citation.case_name for citation in citations],
            [
                "Rael v. Cadena",
                "Aguilar v. Atlantic Richfield Co.",
                "Maple Flooring Mfrs. v. U.S.",
            ],
        )
        self.assertEqual((citations[0].reporter, citations[0].year, citations[0].court), ("N.M.", 1979, "Ct. App."))
        self.assertEqual((citations[1].reporter, citations[1].year), ("Cal.4th", 2001))
        self.assertIsNotNone(extract_context_window(sample_text, citations[0].raw_text)["excerpt"])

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

    def test_short_forms_are_counted_without_becoming_new_authorities(self):
        text = (
            "Brown v. Board of Education, 347 U.S. 483 (1954). "
            "Id. at 495. Brown, 347 U.S. at 495. Foo, supra, at 462."
        )

        citations = extract_citations(text)

        self.assertEqual(
            [citation.case_name for citation in citations],
            ["Brown v. Board of Education", "Id.", "Brown", "Foo, supra"],
        )
        self.assertEqual([citation.pin_cite for citation in citations], [None, "495", "495", "462"])
        self.assertEqual(
            sum(bool(citation.reporter and citation.volume and citation.page) for citation in citations),
            1,
        )

    def test_parallel_reporters_are_grouped_but_repeated_citations_are_not(self):
        text = (
            "Rael v. Cadena, 93 N.M. 684, 604 P.2d 822 (Ct. App. 1979). "
            "Rael v. Cadena, 93 N.M. 684, 604 P.2d 822 (Ct. App. 1979)."
        )

        citations = extract_citations(text)

        self.assertEqual(len(citations), 2)
        self.assertEqual([citation.reporter for citation in citations], ["N.M.", "N.M."])
        self.assertNotEqual(citations[0].source_start, citations[1].source_start)

    def test_reporter_outside_old_handwritten_list_is_recognized(self):
        citations = extract_citations("Smith v. Wilkie, 32 Vet. App. 332 (2020).")

        self.assertEqual(len(citations), 1)
        self.assertEqual(citations[0].case_name, "Smith v. Wilkie")
        self.assertEqual(citations[0].reporter, "Vet. App.")

    def test_statutes_and_regulations_are_recognized(self):
        citations = extract_citations("Claims arise under 42 U.S.C. § 1983 and 12 C.F.R. § 1005.2.")

        self.assertEqual([citation.reporter for citation in citations], ["U.S.C.", "C.F.R."])


if __name__ == "__main__":
    unittest.main()
