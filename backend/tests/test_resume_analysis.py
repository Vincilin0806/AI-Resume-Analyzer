import unittest
from unittest.mock import patch

from backend.services.resume_analysis import analyze_resume_with_ollama


class ResumeAnalysisTests(unittest.TestCase):
    def test_analysis_accepts_flat_or_nested_profiles_and_returns_job_suggestions(self):
        profile = {
            "department": "Not Available",
            "skills": [],
            "academic_marks": {
                "type": "percentage",
                "value": 86,
                "scale": 100,
            },
            "academic_year": "Graduate",
        }
        recommendations = {
            "recommendations": [
                {
                    "role": "Junior Python Developer",
                    "relevant_departments": ["Computer Science Engineering"],
                    "required_skills": ["Programming Languages: Python, SQL"],
                    "suitable_years": ["Graduate"],
                }
            ]
        }
        resume_text = (
            "Bachelor of Engineering - Computer Science and Engineering\n"
            "Skills: Python, SQL\n"
            "Academic marks: 86%\n"
            "Graduate"
        )
        education_entries = [
            "Bachelor of Engineering - Computer Science and Engineering"
        ]

        for profile_response in (profile, {"profile": profile}):
            with self.subTest(profile_response=profile_response):
                with patch(
                    "backend.services.resume_analysis.call_ollama_json",
                    side_effect=[profile_response, recommendations],
                ):
                    result = analyze_resume_with_ollama(
                        resume_text,
                        "Test Candidate",
                        ["Programming Languages: Python, SQL"],
                        education_entries,
                    )

                self.assertEqual(result["profile"]["department"], "Computer Science Engineering")
                self.assertEqual(result["profile"]["skills"], ["Python", "SQL"])
                self.assertEqual(result["profile"]["academic_marks"]["value"], 86)
                self.assertEqual(result["profile"]["academic_year"], "Graduate")
                self.assertEqual(len(result["recommendations"]), 1)
                self.assertEqual(
                    result["recommendations"][0]["role"],
                    "Junior Python Developer",
                )
                self.assertEqual(
                    result["recommendations"][0]["matching_skills"],
                    ["Python", "SQL"],
                )
                self.assertIn(
                    "No employer-specific cutoff was provided",
                    result["recommendations"][0]["academic_eligibility"],
                )


if __name__ == "__main__":
    unittest.main()
