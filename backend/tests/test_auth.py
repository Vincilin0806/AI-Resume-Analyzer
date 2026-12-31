import json
import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.api.auth import _session_cookie_settings
from backend.database import initialize_database
from backend.main import app


def registration_payload(
    email: str = "anu@example.test", full_name: str = "Anu Candidate"
) -> dict[str, str]:
    return {
        "full_name": full_name,
        "email": email,
        "password": "secure-password-123",
        "department": "Computer Science",
        "college_name": "Example University",
        "academic_year": "Final Year",
    }


class AuthenticationTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temporary_directory.name) / "app.db"
        self.environment = patch.dict(
            os.environ,
            {
                "DATABASE_PATH": str(self.database_path),
                "PROFILE_PICTURE_STORAGE_DIR": str(
                    Path(self.temporary_directory.name) / "profile-pictures"
                ),
                "AUTH_COOKIE_SECURE": "false",
            },
        )
        self.environment.start()
        initialize_database()
        self.client_context = TestClient(app)
        self.client = self.client_context.__enter__()

    def tearDown(self):
        self.client_context.__exit__(None, None, None)
        self.environment.stop()
        self.temporary_directory.cleanup()

    def register_and_login(
        self,
        client: TestClient,
        email: str,
        full_name: str,
    ) -> dict:
        response = client.post(
            "/api/auth/register",
            json=registration_payload(email=email, full_name=full_name),
        )
        self.assertEqual(response.status_code, 201, response.text)
        user = response.json()
        login = client.post(
            "/api/auth/login",
            json={"email": email, "password": "secure-password-123"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        return user

    def insert_resume(self, resume_id: str, user_id: str | None) -> None:
        with closing(sqlite3.connect(self.database_path)) as connection:
            connection.execute(
                """
                INSERT INTO resumes (
                    id, original_filename, stored_file_path, extracted_text,
                    candidate_name, email, phone, skills, education, experience,
                    projects, certifications, uploaded_at, processing_status,
                    file_size, user_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    resume_id,
                    f"{resume_id}.pdf",
                    str(Path(self.temporary_directory.name) / f"{resume_id}.pdf"),
                    "Python resume content",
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
                    user_id,
                ),
            )
            connection.commit()

    def test_registration_hashes_password_and_rejects_duplicate_email(self):
        payload = registration_payload()
        response = self.client.post("/api/auth/register", json=payload)

        self.assertEqual(response.status_code, 201, response.text)
        self.assertNotIn("password", response.json())
        with closing(sqlite3.connect(self.database_path)) as connection:
            row = connection.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                (payload["email"],),
            ).fetchone()
        self.assertTrue(row[0].startswith("scrypt$"))
        self.assertNotEqual(row[0], payload["password"])
        duplicate = self.client.post(
            "/api/auth/register",
            json={**payload, "email": payload["email"].upper()},
        )
        self.assertEqual(duplicate.status_code, 409)

    def test_cross_site_cookie_requires_secure_and_supports_none(self):
        self.client.post("/api/auth/register", json=registration_payload())
        with patch.dict(
            os.environ,
            {"AUTH_COOKIE_SECURE": "true", "AUTH_COOKIE_SAMESITE": "none"},
        ):
            login = self.client.post(
                "/api/auth/login",
                json={"email": "anu@example.test", "password": "secure-password-123"},
            )
        self.assertEqual(login.status_code, 200, login.text)
        cookie = login.headers["set-cookie"].casefold()
        self.assertIn("samesite=none", cookie)
        self.assertIn("secure", cookie)

        with patch.dict(
            os.environ,
            {"AUTH_COOKIE_SECURE": "false", "AUTH_COOKIE_SAMESITE": "none"},
        ):
            with self.assertRaisesRegex(RuntimeError, "AUTH_COOKIE_SECURE=true"):
                _session_cookie_settings()

    def test_login_profile_update_password_change_and_logout(self):
        self.client.post("/api/auth/register", json=registration_payload())
        self.assertEqual(
            self.client.get("/api/users/me").status_code,
            401,
        )
        login = self.client.post(
            "/api/auth/login",
            json={"email": "ANU@example.test", "password": "secure-password-123"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        cookie = login.cookies.get("nextstep_session")
        self.assertTrue(cookie)
        set_cookie = login.headers["set-cookie"].casefold()
        self.assertIn("httponly", set_cookie)
        self.assertIn("samesite=lax", set_cookie)

        profile = self.client.get("/api/users/me")
        self.assertEqual(profile.json()["full_name"], "Anu Candidate")
        updated = self.client.put(
            "/api/users/me",
            json={
                "full_name": "Anushiya Candidate",
                "email": "anushiya@example.test",
                "department": "Data Science",
                "college_name": "New University",
                "academic_year": "Graduate",
                "phone_number": "+1 555 010 2222",
                "profile_data": {
                    "personal": {
                        "fullName": "Anushiya Candidate",
                        "email": "anushiya@example.test",
                        "phone": "+1 555 010 2222",
                    },
                    "education": {
                        "college": "New University",
                        "specialization": "Data Science",
                        "currentYear": "Graduate",
                    },
                },
            },
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["full_name"], "Anushiya Candidate")
        self.assertEqual(updated.json()["department"], "Data Science")
        self.assertEqual(
            updated.json()["profile_data"]["personal"]["fullName"],
            "Anushiya Candidate",
        )

        password_change = self.client.put(
            "/api/users/me/password",
            json={
                "current_password": "secure-password-123",
                "new_password": "new-secure-password-456",
            },
        )
        self.assertEqual(password_change.status_code, 200, password_change.text)
        logout = self.client.post("/api/auth/logout")
        self.assertEqual(logout.status_code, 200)
        self.assertEqual(self.client.get("/api/users/me").status_code, 401)

        second_client = TestClient(app)
        bad_login = second_client.post(
            "/api/auth/login",
            json={"email": "anushiya@example.test", "password": "secure-password-123"},
        )
        self.assertEqual(bad_login.status_code, 401)
        good_login = second_client.post(
            "/api/auth/login",
            json={"email": "anushiya@example.test", "password": "new-secure-password-456"},
        )
        self.assertEqual(good_login.status_code, 200, good_login.text)
        self.assertEqual(good_login.json()["full_name"], "Anushiya Candidate")
        self.assertEqual(
            second_client.get("/api/users/me").json()["profile_data"]["personal"]["fullName"],
            "Anushiya Candidate",
        )

    def test_resume_and_builder_data_are_private_and_legacy_rows_stay_unassigned(self):
        first_user = self.register_and_login(
            self.client, "first@example.test", "First User"
        )
        second_client = TestClient(app)
        second_user = self.register_and_login(
            second_client, "second@example.test", "Second User"
        )
        self.insert_resume("legacy-resume", None)
        self.insert_resume("first-resume", first_user["id"])
        self.insert_resume("second-resume", second_user["id"])

        first_resumes = self.client.get("/api/resumes")
        second_resumes = second_client.get("/api/resumes")
        self.assertEqual([item["id"] for item in first_resumes.json()["items"]], ["first-resume"])
        self.assertEqual([item["id"] for item in second_resumes.json()["items"]], ["second-resume"])
        self.assertIsNone(first_resumes.json()["items"][0]["analysis"])
        self.assertIn(
            "resume_score",
            first_resumes.json()["items"][0]["content_score"],
        )
        self.assertEqual(
            self.client.get("/api/resumes/second-resume").status_code,
            404,
        )
        self.assertEqual(
            second_client.get("/api/resumes/legacy-resume").status_code,
            404,
        )
        self.assertEqual(
            second_client.get("/api/resumes/first-resume/view").status_code,
            404,
        )

        draft = self.client.post(
            "/api/builder/resumes",
            json={"title": "First draft", "data": {}},
        )
        self.assertEqual(draft.status_code, 201, draft.text)
        draft_id = draft.json()["id"]
        self.assertEqual(
            self.client.get("/api/builder/resumes").json()["items"][0]["id"],
            draft_id,
        )
        self.assertEqual(
            second_client.get("/api/builder/resumes").json()["items"],
            [],
        )
        self.assertEqual(
            second_client.get(f"/api/builder/resumes/{draft_id}").status_code,
            404,
        )
        self.assertEqual(
            second_client.put(
                f"/api/builder/resumes/{draft_id}",
                json={"title": "Stolen draft", "data": {}},
            ).status_code,
            404,
        )

    def test_profile_updates_are_isolated_between_accounts(self):
        self.register_and_login(self.client, "first@example.test", "First User")
        second_client = TestClient(app)
        self.register_and_login(second_client, "second@example.test", "Second User")

        updated = self.client.put(
            "/api/users/me",
            json={
                "full_name": "Anushya",
                "email": "first@example.test",
                "department": "Computer Science",
                "college_name": "Example University",
                "academic_year": "Final Year",
                "profile_data": {"personal": {"fullName": "Anushya"}},
            },
        )

        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(self.client.get("/api/users/me").json()["full_name"], "Anushya")
        self.assertEqual(
            second_client.get("/api/users/me").json()["full_name"],
            "Second User",
        )

    def test_profile_picture_is_private_and_validates_upload(self):
        user = self.register_and_login(
            self.client, "photo@example.test", "Photo User"
        )
        no_picture = self.client.get("/api/users/me/profile-picture")
        self.assertEqual(no_picture.status_code, 404)

        png = (
            b"\x89PNG\r\n\x1a\n"
            b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
            b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
        )
        upload = self.client.post(
            "/api/users/me/profile-picture",
            files={"file": ("profile.png", png, "image/png")},
        )
        self.assertEqual(upload.status_code, 200, upload.text)
        self.assertIsNotNone(upload.json()["profile_picture_url"])
        picture = self.client.get("/api/users/me/profile-picture")
        self.assertEqual(picture.status_code, 200)
        self.assertEqual(picture.headers["content-type"], "image/png")

        other_client = TestClient(app)
        self.register_and_login(other_client, "other@example.test", "Other User")
        self.assertEqual(
            other_client.get("/api/users/me/profile-picture").status_code,
            404,
        )


if __name__ == "__main__":
    unittest.main()
