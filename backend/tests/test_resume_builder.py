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

from backend.api.resume_builder import (
    ResumeDraftRequest,
    create_builder_resume,
    generate_builder_resume,
    get_builder_resume,
    list_builder_resumes,
    update_builder_resume,
)
from backend.database import initialize_database
from backend.services.resume_builder import generate_resume_content


def sample_data() -> dict:
    return {
        "personalDetails": {
            "fullName": "Test Candidate",
            "email": "candidate@example.test",
            "phone": "+1 555 123 4567",
            "location": "Test City",
            "linkedinUrl": "",
            "githubUrl": "",
            "portfolioUrl": "",
        },
        "careerObjective": "Seeking a data analyst role using Python and SQL.",
        "education": [],
        "skills": ["Python", "SQL"],
        "projects": [
            {
                "id": "project-1",
                "title": "Data dashboard",
                "description": "Built a dashboard using Tableau.",
                "technologies": ["Tableau"],
                "link": "",
            }
        ],
        "internships": [],
        "certifications": [],
        "achievements": [],
        "languages": [],
        "workExperience": [
            {
                "id": "work-1",
                "companyName": "Example Co",
                "jobTitle": "Analyst",
                "startDate": "2022",
                "endDate": "Present",
                "description": "Created Python reports and SQL dashboards.",
            },
            {
                "id": "work-2",
                "companyName": "Example Co",
                "jobTitle": "Assistant",
                "startDate": "",
                "endDate": "",
                "description": "",
            },
        ],
    }


def generated_content() -> dict:
    return {
        "careerObjective": "Seeking a data analyst role focused on Python and SQL.",
        "workExperience": [
            {
                "id": "work-1",
                "bulletPoints": ["Created Python reports and SQL dashboards."],
            },
            {"id": "work-2", "bulletPoints": []},
        ],
        "internships": [],
        "projects": [
            {"id": "project-1", "bulletPoints": ["Built a Tableau dashboard."]}
        ],
    }


class ResumeBuilderTests(unittest.TestCase):
    @patch("backend.services.resume_builder.call_ollama_json")
    def test_generation_is_grounded_and_omits_personal_contact_details(
        self, call_ollama_json
    ):
        call_ollama_json.return_value = generated_content()

        result = generate_resume_content(sample_data())

        self.assertEqual(result["workExperience"][0]["id"], "work-1")
        self.assertEqual(result["projects"][0]["bulletPoints"], ["Built a Tableau dashboard."])
        prompt = call_ollama_json.call_args.args[1]
        self.assertNotIn("candidate@example.test", prompt)
        self.assertNotIn("+1 555 123 4567", prompt)
        self.assertNotIn("Test Candidate", prompt)

    @patch("backend.services.resume_builder.call_ollama_json")
    def test_generation_retries_an_omitted_nonempty_objective(self, call_ollama_json):
        incomplete = generated_content()
        incomplete["careerObjective"] = ""
        call_ollama_json.side_effect = [
            incomplete,
            {
                "careerObjective": "Seeking a data analyst role using Python and SQL."
            },
        ]

        result = generate_resume_content(sample_data())

        self.assertEqual(
            result["careerObjective"],
            "Seeking a data analyst role using Python and SQL.",
        )
        self.assertEqual(call_ollama_json.call_count, 2)

    @patch("backend.services.resume_builder.call_ollama_json")
    def test_generation_discards_unsupported_facts(self, call_ollama_json):
        response = generated_content()
        response["workExperience"][0]["bulletPoints"] = [
            "Created Python reports and SQL dashboards.",
            "Led a team of 10 analysts.",
        ]
        call_ollama_json.return_value = response

        result = generate_resume_content(sample_data())

        self.assertEqual(
            result["workExperience"][0]["bulletPoints"],
            ["Created Python reports and SQL dashboards."],
        )

    def test_draft_request_rejects_unknown_templates(self):
        with self.assertRaises(ValidationError):
            ResumeDraftRequest.model_validate(
                {
                    "title": "Resume",
                    "template": "unlisted",
                    "data": sample_data(),
                }
            )

    def test_builder_drafts_persist_separately_from_analyzer_resumes(self):
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "app.db"
            with patch.dict(os.environ, {"DATABASE_PATH": str(database_path)}):
                initialize_database()
                request = ResumeDraftRequest(
                    title="Data Analyst Resume",
                    template="modern",
                    data=sample_data(),
                )
                user = {"id": "test-user"}
                document = create_builder_resume(request, user)
                with patch(
                    "backend.api.resume_builder.generate_resume_content",
                    return_value=generated_content(),
                ):
                    generated = asyncio.run(
                        generate_builder_resume(document["id"], user)
                    )

                loaded = get_builder_resume(document["id"], user)
                self.assertEqual(
                    loaded["generatedContent"]["careerObjective"],
                    generated_content()["careerObjective"],
                )
                self.assertTrue(
                    list_builder_resumes(user)["items"][0]["hasGeneratedContent"]
                )

                changed_data = sample_data()
                changed_data["careerObjective"] = "Seeking a reporting analyst role."
                updated = update_builder_resume(
                    document["id"],
                    ResumeDraftRequest(
                        title="Data Analyst Resume",
                        template="modern",
                        data=changed_data,
                    ),
                    user,
                )
                self.assertIsNone(updated["generatedContent"])

                with closing(sqlite3.connect(database_path)) as connection:
                    tables = {
                        row[0]
                        for row in connection.execute(
                            "SELECT name FROM sqlite_master WHERE type = 'table'"
                        )
                    }
                    analyzer_columns = {
                        row[1]
                        for row in connection.execute("PRAGMA table_info(resumes)")
                    }
                self.assertIn("resumes", tables)
                self.assertIn("resume_builder_documents", tables)
                self.assertNotIn("input_data", analyzer_columns)
                self.assertEqual(generated["template"], "modern")


if __name__ == "__main__":
    unittest.main()
