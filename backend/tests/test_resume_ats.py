import asyncio
import json
import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from pydantic import ValidationError

from backend.api.resumes import ATSScanRequest, get_resume, scan_resume_for_ats
from backend.database import initialize_database
from backend.services.resume_ats import analyze_resume_for_ats


class ResumeATSAnalysisTests(unittest.TestCase):
    @patch("backend.services.resume_ats.call_ollama_json")
    def test_skill_evidence_is_matched_from_resume_with_word_boundaries(
        self, call_ollama_json
    ):
        call_ollama_json.return_value = {
            "role_title": "Software Developer",
            "requirements": [
                {
                    "category": "skill",
                    "requirement": "JavaScript",
                    "importance": "required",
                    "evidence_quote": "",
                },
                {
                    "category": "skill",
                    "requirement": "Git",
                    "importance": "required",
                    "evidence_quote": "GitHub",
                },
            ],
        }

        report = analyze_resume_for_ats(
            "Technical skills: JavaScript and GitHub.",
            None,
            "Software developer requiring JavaScript and Git.",
        )

        self.assertEqual(report["skill_score"], 50)
        self.assertEqual(report["skills"][0]["evidence"], "JavaScript")
        self.assertIsNone(report["skills"][1]["evidence"])

    @patch("backend.services.resume_ats.call_ollama_json")
    def test_scores_requirements_only_when_evidence_is_in_the_resume(
        self, call_ollama_json
    ):
        call_ollama_json.return_value = {
            "role_title": "Data Analyst",
            "requirements": [
                {
                    "category": "qualification",
                    "requirement": "Bachelor's degree",
                    "importance": "required",
                    "evidence_quote": "Bachelor of Science in Computer Science",
                },
                {
                    "category": "qualification",
                    "requirement": "Master's degree",
                    "importance": "required",
                    "evidence_quote": "Master of Business Administration",
                },
                {
                    "category": "qualification",
                    "requirement": "Python",
                    "importance": "required",
                    "evidence_quote": "Python",
                },
                {
                    "category": "keyword",
                    "requirement": "Cloud deployment",
                    "importance": "preferred",
                    "evidence_quote": "cloud deployment experience",
                },
            ],
        }

        report = analyze_resume_for_ats(
            "Bachelor of Science in Computer Science. Skilled in Python.",
            None,
            "Data Analyst role requiring a bachelor's degree, Python, and cloud deployment experience.",
        )

        self.assertEqual(report["overall_score"], 65)
        self.assertEqual(report["qualification_score"], 50)
        self.assertEqual(report["skill_score"], 100)
        self.assertEqual(report["keyword_score"], 0)
        self.assertIsNone(report["qualifications"][1]["evidence"])
        self.assertIsNone(report["keywords"][0]["evidence"])

    def test_ats_scan_request_requires_a_job_description(self):
        with self.assertRaises(ValidationError):
            ATSScanRequest(job_description="Too short")

    @patch("backend.api.resumes.analyze_resume_for_ats")
    def test_ats_scan_is_saved_and_returned_with_resume(self, analyze_resume):
        analyze_resume.return_value = {
            "role_title": "Data Analyst",
            "overall_score": 80,
            "qualification_score": 100,
            "skill_score": 75,
            "keyword_score": 50,
            "qualifications": [],
            "skills": [],
            "keywords": [],
            "model": "qwen2.5:1.5b",
        }
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "app.db"
            with patch.dict(os.environ, {"DATABASE_PATH": str(database_path)}):
                initialize_database()
                with closing(sqlite3.connect(database_path)) as connection:
                    connection.execute(
                        """
                        INSERT INTO resumes (
                            id, original_filename, stored_file_path, extracted_text,
                            candidate_name, email, phone, skills, education, experience,
                            projects,                             certifications, uploaded_at, processing_status, file_size,
                            user_id
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            "test-resume",
                            "resume.pdf",
                            str(Path(directory) / "resume.pdf"),
                            "Python and a computer science degree",
                            "Candidate",
                            None,
                            None,
                            json.dumps(["Python"]),
                            json.dumps([]),
                            json.dumps([]),
                            json.dumps([]),
                            json.dumps([]),
                            "2026-01-01T00:00:00+00:00",
                            "processed",
                            100,
                            "test-user",
                        ),
                    )
                    connection.commit()

                result = asyncio.run(
                    scan_resume_for_ats(
                        "test-resume",
                        ATSScanRequest(
                            job_description="Data analyst role requiring Python skills and a relevant degree."
                        ),
                        {"id": "test-user"},
                    )
                )
                stored_resume = get_resume("test-resume", {"id": "test-user"})

        self.assertEqual(result["ats_scan"]["overall_score"], 80)
        self.assertEqual(stored_resume["ats_scan"]["overall_score"], 80)
        self.assertIsNotNone(stored_resume["ats_scanned_at"])


if __name__ == "__main__":
    unittest.main()
