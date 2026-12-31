import io
import os
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import pymupdf
from fastapi.testclient import TestClient

from backend.database import initialize_database
from backend.main import app


def _pdf_bytes(text: str) -> bytes:
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((72, 72), text)
    contents = document.tobytes()
    document.close()
    return contents


def _docx_bytes(paragraphs: list[str]) -> bytes:
    body = "".join(
        f"<w:p><w:r><w:t>{paragraph}</w:t></w:r></w:p>"
        for paragraph in paragraphs
    )
    document = (
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{body}</w:body></w:document>"
    )
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("word/document.xml", document)
    return stream.getvalue()


class ResumeUploadTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        root = Path(self.temporary_directory.name)
        self.environment = patch.dict(
            os.environ,
            {
                "DATABASE_PATH": str(root / "app.db"),
                "RESUME_STORAGE_DIR": str(root / "uploads"),
                "AUTH_COOKIE_SECURE": "false",
            },
        )
        self.environment.start()
        initialize_database()
        self.client_context = TestClient(app)
        self.client = self.client_context.__enter__()
        registration = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Anushya",
                "email": "anushya@example.test",
                "password": "secure-password-123",
                "department": "Computer Science",
                "college_name": "Example University",
                "academic_year": "Graduate",
            },
        )
        self.assertEqual(registration.status_code, 201, registration.text)
        login = self.client.post(
            "/api/auth/login",
            json={"email": "anushya@example.test", "password": "secure-password-123"},
        )
        self.assertEqual(login.status_code, 200, login.text)

    def tearDown(self):
        self.client_context.__exit__(None, None, None)
        self.environment.stop()
        self.temporary_directory.cleanup()

    def test_pdf_and_docx_are_extracted_scored_and_saved_per_account(self):
        complete_text = (
            "Anushya Candidate\nSkills\nPython, SQL, React, Docker\n"
            "Education\nBachelor of Science, Example University, 2022\n"
            "Experience\nSoftware Engineer, Example Co, 2022 - 2025\n"
            "- Developed Python services and reduced processing time by 35%.\n"
            "Projects\nPortfolio dashboard using React and SQL\n"
            "Certifications\nAWS Certified Cloud Practitioner\n"
        )
        minimal_text = "Another Candidate\nInterested in learning technology."
        first = self.client.post(
            "/api/resumes/upload",
            files={"file": ("detailed.pdf", _pdf_bytes(complete_text), "application/pdf")},
        )
        second = self.client.post(
            "/api/resumes/upload",
            files={"file": ("minimal.pdf", _pdf_bytes(minimal_text), "application/pdf")},
        )
        docx_text = [
            "Anushya DOCX Candidate",
            "Skills",
            "Python, SQL",
            "Education",
            "Bachelor of Engineering, Example Institute, 2023",
        ]
        word = self.client.post(
            "/api/resumes/upload",
            files={
                "file": (
                    "candidate.docx",
                    _docx_bytes(docx_text),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )

        self.assertEqual(first.status_code, 201, first.text)
        self.assertEqual(second.status_code, 201, second.text)
        self.assertEqual(word.status_code, 201, word.text)
        first_data = first.json()
        second_data = second.json()
        word_data = word.json()
        self.assertIn("Python", first_data["extracted_text"])
        self.assertIn("Example Institute", word_data["extracted_text"])
        self.assertIsNone(first_data["analysis"])
        self.assertTrue(
            any(
                item["category"] == "Skills"
                for item in first_data["content_score"]["score_breakdown"]
            )
        )
        self.assertNotEqual(
            first_data["content_score"]["resume_score"],
            second_data["content_score"]["resume_score"],
        )
        self.assertEqual(
            first_data["content_score"]["resume_score"],
            self.client.get(f"/api/resumes/{first_data['id']}").json()[
                "content_score"
            ]["resume_score"],
        )
        docx_view = self.client.get(f"/api/resumes/{word_data['id']}/view")
        self.assertEqual(docx_view.status_code, 200, docx_view.text)
        self.assertEqual(
            docx_view.headers["content-type"],
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )

        another_client = TestClient(app)
        other_registration = another_client.post(
            "/api/auth/register",
            json={
                "full_name": "Other Candidate",
                "email": "other@example.test",
                "password": "secure-password-456",
                "department": "Design",
                "college_name": "Other University",
                "academic_year": "Graduate",
            },
        )
        self.assertEqual(other_registration.status_code, 201)
        another_client.post(
            "/api/auth/login",
            json={"email": "other@example.test", "password": "secure-password-456"},
        )
        self.assertEqual(
            another_client.get(f"/api/resumes/{first_data['id']}").status_code,
            404,
        )
        self.assertEqual(
            another_client.get(f"/api/resumes/{word_data['id']}/view").status_code,
            404,
        )
        self.assertEqual(
            {item["id"] for item in self.client.get("/api/resumes").json()["items"]},
            {first_data["id"], second_data["id"], word_data["id"]},
        )

    def test_invalid_docx_is_rejected_without_storing_a_resume(self):
        response = self.client.post(
            "/api/resumes/upload",
            files={"file": ("broken.docx", b"not a zip archive", "application/octet-stream")},
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(self.client.get("/api/resumes").json()["items"], [])

    @patch("backend.api.resumes.analyze_resume_with_ollama")
    def test_ai_analysis_keeps_the_upload_content_score(self, analyze_with_ollama):
        uploaded = self.client.post(
            "/api/resumes/upload",
            files={
                "file": (
                    "candidate.pdf",
                    _pdf_bytes(
                        "Candidate\nSkills\nPython, SQL\nEducation\n"
                        "Bachelor of Science, Example University, 2022\n"
                        "Experience\nDeveloper, Example Co, 2022 - 2025\n"
                        "- Developed Python services for 20 users."
                    ),
                    "application/pdf",
                )
            },
        )
        self.assertEqual(uploaded.status_code, 201, uploaded.text)
        resume_id = uploaded.json()["id"]
        upload_score = uploaded.json()["content_score"]["resume_score"]
        analyze_with_ollama.return_value = {
            "profile": {
                "department": "Computer Science Engineering",
                "skills": ["Python", "SQL"],
                "academic_marks": {"type": "Not Available", "value": None, "scale": None},
                "academic_year": "Graduate",
            },
            "summary": "A software engineering candidate.",
            "recommendations": [],
            "model": "test-model",
            "available_factors": ["skills"],
        }

        response = self.client.post(f"/api/resumes/{resume_id}/analyze")
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json()["content_score"]["resume_score"],
            upload_score,
        )
        saved = self.client.get(f"/api/resumes/{resume_id}")
        self.assertEqual(saved.json()["content_score"]["resume_score"], upload_score)
        self.assertEqual(saved.json()["analysis"]["model"], "test-model")


if __name__ == "__main__":
    unittest.main()
