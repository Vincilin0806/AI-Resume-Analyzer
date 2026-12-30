import json
import logging
import sqlite3
import uuid
import asyncio
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from backend.database import get_database_path
from backend.api.auth import get_current_user
from backend.services.resume_builder import generate_resume_content


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/builder/resumes", tags=["resume-builder"])
TemplateName = Literal["classic", "modern", "executive"]


def _to_camel_case(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class BuilderModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=_to_camel_case,
        populate_by_name=True,
        extra="forbid",
    )


class PersonalDetails(BuilderModel):
    full_name: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=40)
    location: str = Field(default="", max_length=160)
    linkedin_url: str = Field(default="", max_length=300)
    github_url: str = Field(default="", max_length=300)
    portfolio_url: str = Field(default="", max_length=300)


class EducationEntry(BuilderModel):
    id: str = Field(min_length=1, max_length=80)
    institution: str = Field(default="", max_length=180)
    degree: str = Field(default="", max_length=160)
    specialization: str = Field(default="", max_length=160)
    graduation_year: str = Field(default="", max_length=40)
    grade: str = Field(default="", max_length=80)
    details: str = Field(default="", max_length=1200)


class ExperienceEntry(BuilderModel):
    id: str = Field(min_length=1, max_length=80)
    company_name: str = Field(default="", max_length=180)
    job_title: str = Field(default="", max_length=160)
    start_date: str = Field(default="", max_length=40)
    end_date: str = Field(default="", max_length=40)
    description: str = Field(default="", max_length=4000)


class ProjectEntry(BuilderModel):
    id: str = Field(min_length=1, max_length=80)
    title: str = Field(default="", max_length=180)
    description: str = Field(default="", max_length=4000)
    technologies: list[str] = Field(default_factory=list, max_length=40)
    link: str = Field(default="", max_length=300)


class CertificationEntry(BuilderModel):
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(default="", max_length=180)
    organization: str = Field(default="", max_length=180)
    issue_date: str = Field(default="", max_length=40)
    credential_url: str = Field(default="", max_length=300)


class BuilderResumeData(BuilderModel):
    personal_details: PersonalDetails = Field(default_factory=PersonalDetails)
    career_objective: str = Field(default="", max_length=2000)
    education: list[EducationEntry] = Field(default_factory=list, max_length=12)
    skills: list[str] = Field(default_factory=list, max_length=100)
    projects: list[ProjectEntry] = Field(default_factory=list, max_length=20)
    internships: list[ExperienceEntry] = Field(default_factory=list, max_length=20)
    certifications: list[CertificationEntry] = Field(default_factory=list, max_length=30)
    achievements: list[str] = Field(default_factory=list, max_length=40)
    languages: list[str] = Field(default_factory=list, max_length=30)
    work_experience: list[ExperienceEntry] = Field(default_factory=list, max_length=20)


class ResumeDraftRequest(BuilderModel):
    title: str = Field(min_length=1, max_length=160)
    template: TemplateName = "classic"
    data: BuilderResumeData


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(get_database_path())
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@contextmanager
def _transaction() -> Iterator[sqlite3.Connection]:
    connection = _connect()
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def _encode_document(request: ResumeDraftRequest) -> tuple[str, str, str]:
    return (
        request.title.strip(),
        request.template,
        json.dumps(request.data.model_dump(by_alias=True), ensure_ascii=False),
    )


def _decode_document(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "template": row["template"],
        "data": json.loads(row["input_data"]),
        "generatedContent": json.loads(row["generated_content"])
        if row["generated_content"]
        else None,
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def _load_document(
    connection: sqlite3.Connection, document_id: str, user_id: str
) -> sqlite3.Row:
    row = connection.execute(
        "SELECT * FROM resume_builder_documents WHERE id = ? AND user_id = ?",
        (document_id, user_id),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Builder resume not found.")
    return row


@router.get("")
def list_builder_resumes(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _transaction() as connection:
            rows = connection.execute(
                """
                SELECT id, title, template, generated_content, updated_at
                FROM resume_builder_documents
                WHERE user_id = ?
                ORDER BY updated_at DESC, id DESC
                """,
                (current_user["id"],),
            ).fetchall()
    except sqlite3.Error as error:
        logger.exception("Could not retrieve builder resumes")
        raise HTTPException(
            status_code=500, detail="Saved builder resumes are temporarily unavailable."
        ) from error
    return {
        "items": [
            {
                "id": row["id"],
                "title": row["title"],
                "template": row["template"],
                "hasGeneratedContent": row["generated_content"] is not None,
                "updatedAt": row["updated_at"],
            }
            for row in rows
        ]
    }


@router.post("", status_code=201)
def create_builder_resume(
    request: ResumeDraftRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    document_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    title, template, input_data = _encode_document(request)
    try:
        with _transaction() as connection:
            connection.execute(
                """
                INSERT INTO resume_builder_documents (
                    id, title, template, input_data, generated_content,
                    created_at, updated_at, user_id
                ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)
                """,
                (
                    document_id,
                    title,
                    template,
                    input_data,
                    created_at,
                    created_at,
                    current_user["id"],
                ),
            )
            row = _load_document(connection, document_id, current_user["id"])
    except sqlite3.Error as error:
        logger.exception("Could not create builder resume")
        raise HTTPException(
            status_code=500, detail="The builder resume could not be saved."
        ) from error
    return _decode_document(row)


@router.get("/{document_id}")
def get_builder_resume(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _transaction() as connection:
            row = _load_document(connection, document_id, current_user["id"])
    except HTTPException:
        raise
    except sqlite3.Error as error:
        logger.exception("Could not retrieve builder resume %s", document_id)
        raise HTTPException(
            status_code=500, detail="The builder resume is temporarily unavailable."
        ) from error
    return _decode_document(row)


@router.put("/{document_id}")
def update_builder_resume(
    document_id: str,
    request: ResumeDraftRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    title, template, input_data = _encode_document(request)
    updated_at = datetime.now(timezone.utc).isoformat()
    try:
        with _transaction() as connection:
            row = _load_document(connection, document_id, current_user["id"])
            generated_content = (
                row["generated_content"]
                if row["input_data"] == input_data
                else None
            )
            connection.execute(
                """
                UPDATE resume_builder_documents
                SET title = ?, template = ?, input_data = ?,
                    generated_content = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (
                    title,
                    template,
                    input_data,
                    generated_content,
                    updated_at,
                    document_id,
                    current_user["id"],
                ),
            )
            updated_row = _load_document(
                connection, document_id, current_user["id"]
            )
    except HTTPException:
        raise
    except sqlite3.Error as error:
        logger.exception("Could not update builder resume %s", document_id)
        raise HTTPException(
            status_code=500, detail="The builder resume could not be updated."
        ) from error
    return _decode_document(updated_row)


@router.post("/{document_id}/generate")
async def generate_builder_resume(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _transaction() as connection:
            row = _load_document(connection, document_id, current_user["id"])
    except HTTPException:
        raise
    except sqlite3.Error as error:
        logger.exception("Could not load builder resume %s for generation", document_id)
        raise HTTPException(
            status_code=500, detail="Resume generation could not be started."
        ) from error

    data = json.loads(row["input_data"])
    if not any(
        [
            data["careerObjective"].strip(),
            *(
                entry["description"].strip()
                for section in ("workExperience", "internships", "projects")
                for entry in data[section]
            ),
        ]
    ):
        raise HTTPException(
            status_code=422,
            detail=(
                "Add a career objective or descriptions for experience, internships, "
                "or projects before generating."
            ),
        )
    try:
        generated_content = await asyncio.to_thread(generate_resume_content, data)
    except RuntimeError as error:
        logger.warning("Ollama generation failed for builder resume %s: %s", document_id, error)
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        logger.exception("Ollama returned unusable content for builder resume %s", document_id)
        raise HTTPException(status_code=502, detail=str(error)) from error

    updated_at = datetime.now(timezone.utc).isoformat()
    try:
        with _transaction() as connection:
            cursor = connection.execute(
                """
                UPDATE resume_builder_documents
                SET generated_content = ?, updated_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (
                    json.dumps(generated_content, ensure_ascii=False),
                    updated_at,
                    document_id,
                    current_user["id"],
                ),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Builder resume not found.")
            updated_row = _load_document(
                connection, document_id, current_user["id"]
            )
    except HTTPException:
        raise
    except sqlite3.Error as error:
        logger.exception("Could not save generated builder resume %s", document_id)
        raise HTTPException(
            status_code=500, detail="Generated resume content could not be saved."
        ) from error
    return _decode_document(updated_row)
