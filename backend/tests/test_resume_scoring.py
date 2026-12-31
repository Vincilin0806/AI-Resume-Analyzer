import unittest

from backend.api.resumes import extract_resume_details
from backend.services.resume_scoring import score_resume


class ResumeScoringTests(unittest.TestCase):
    def test_score_is_deterministic_and_responds_to_resume_evidence(self):
        detailed_resume = (
            "Skills\nPython, SQL, React, Docker\n"
            "Education\nBachelor of Science, Example University, 2022\n"
            "Experience\nSoftware Engineer, Example Co, 2022 - 2025\n"
            "- Developed Python services and reduced processing time by 35%.\n"
            "Projects\nPortfolio dashboard using React and SQL\n"
            "Certifications\nAWS Certified Cloud Practitioner\n"
            "Achievements\nImproved reporting for 200 users\n"
        )
        brief_resume = "Resume\nA student interested in technology."

        detailed_details = extract_resume_details(detailed_resume)
        brief_details = extract_resume_details(brief_resume)
        detailed_score = score_resume(detailed_resume, detailed_details)
        repeated_score = score_resume(detailed_resume, detailed_details)
        brief_score = score_resume(brief_resume, brief_details)

        self.assertEqual(detailed_score, repeated_score)
        self.assertGreater(detailed_score["resume_score"], brief_score["resume_score"])
        self.assertEqual(
            {item["category"] for item in detailed_score["score_breakdown"]},
            {
                "Skills",
                "Education",
                "Work experience",
                "Projects",
                "Certifications",
                "Achievements",
                "Formatting",
                "Resume language",
            },
        )
        self.assertTrue(detailed_score["feedback"])
        self.assertIn("job description", detailed_score["scoring_note"])


if __name__ == "__main__":
    unittest.main()
