import os
import sqlite3
from contextlib import closing
from pathlib import Path


DEFAULT_DATABASE_PATH = Path(__file__).resolve().parent / "data" / "app.db"


def get_database_path() -> Path:
    configured_path = os.getenv("DATABASE_PATH")
    return Path(configured_path) if configured_path else DEFAULT_DATABASE_PATH


def initialize_database() -> None:
    database_path = get_database_path()
    database_path.parent.mkdir(parents=True, exist_ok=True)

    with closing(sqlite3.connect(database_path)) as connection:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("SELECT 1")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                password_hash TEXT NOT NULL,
                department TEXT NOT NULL,
                college_name TEXT NOT NULL,
                academic_year TEXT NOT NULL,
                phone_number TEXT NOT NULL DEFAULT '',
                profile_picture_path TEXT,
                profile_data TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS user_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS user_sessions_user_id_idx ON user_sessions(user_id)"
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS resumes (
                id TEXT PRIMARY KEY,
                original_filename TEXT NOT NULL,
                stored_file_path TEXT NOT NULL,
                extracted_text TEXT NOT NULL,
                candidate_name TEXT,
                email TEXT,
                phone TEXT,
                skills TEXT NOT NULL,
                education TEXT NOT NULL,
                experience TEXT NOT NULL,
                projects TEXT NOT NULL,
                certifications TEXT NOT NULL,
                uploaded_at TEXT NOT NULL,
                processing_status TEXT NOT NULL,
                file_size INTEGER NOT NULL
            )
            """
        )
        resume_columns = {
            row[1] for row in connection.execute("PRAGMA table_info(resumes)")
        }
        if "user_id" not in resume_columns:
            connection.execute("ALTER TABLE resumes ADD COLUMN user_id TEXT")
        connection.execute(
            "CREATE INDEX IF NOT EXISTS resumes_user_uploaded_idx "
            "ON resumes(user_id, uploaded_at DESC)"
        )
        existing_columns = {
            row[1] for row in connection.execute("PRAGMA table_info(resumes)")
        }
        analysis_columns = {
            "academic_department": "TEXT",
            "academic_marks": "TEXT",
            "academic_year": "TEXT",
            "analysis_results": "TEXT",
            "analyzed_at": "TEXT",
            "ats_scan_results": "TEXT",
            "ats_scanned_at": "TEXT",
        }
        for column, column_type in analysis_columns.items():
            if column not in existing_columns:
                connection.execute(
                    f"ALTER TABLE resumes ADD COLUMN {column} {column_type}"
                )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS resume_builder_documents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                template TEXT NOT NULL,
                input_data TEXT NOT NULL,
                generated_content TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        builder_columns = {
            row[1]
            for row in connection.execute(
                "PRAGMA table_info(resume_builder_documents)"
            )
        }
        if "user_id" not in builder_columns:
            connection.execute(
                "ALTER TABLE resume_builder_documents ADD COLUMN user_id TEXT"
            )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS builder_documents_user_updated_idx "
            "ON resume_builder_documents(user_id, updated_at DESC)"
        )
        connection.commit()


def check_database_connection() -> bool:
    with closing(sqlite3.connect(get_database_path())) as connection:
        return connection.execute("SELECT 1").fetchone() == (1,)
