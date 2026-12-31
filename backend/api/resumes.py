import json
import logging
import os
import re
import sqlite3
import uuid
import asyncio
import xml.etree.ElementTree as ET
import zipfile
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pymupdf
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field, field_validator
from fastapi.responses import FileResponse

from backend.database import get_database_path
from backend.api.auth import get_current_user
from backend.services.resume_ats import analyze_resume_for_ats
from backend.services.resume_analysis import analyze_resume_with_ollama
from backend.services.resume_scoring import score_resume


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/resumes", tags=["resumes"])
MAX_RESUME_SIZE = 10 * 1024 * 1024
MAX_DOCX_XML_SIZE = 20 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024
MAX_JOB_DESCRIPTION_SIZE = 20_000
SECTION_NAMES = {
    "skills": ("skills", "technical skills", "core competencies"),
    "education": ("education", "academic background"),
    "experience": ("experience", "work experience", "employment history", "work history"),
    "projects": ("projects", "personal projects", "selected projects"),
    "certifications": ("certifications", "certificates", "licenses"),
}
SECTION_ENDINGS = tuple(
    heading
    for headings in SECTION_NAMES.values()
    for heading in headings
)
SKILL_TERMS = (
    "python", "java", "javascript", "typescript", "react", "next.js", "node.js",
    "fastapi", "django", "flask", "sql", "sqlite", "postgresql", "mysql",
    "html", "css", "aws", "azure", "gcp", "docker", "kubernetes", "git",
    "machine learning", "data analysis", "pandas", "numpy", "power bi", "excel",
    "communication", "leadership", "project management",
)


class ATSScanRequest(BaseModel):
    job_description: str = Field(min_length=50, max_length=MAX_JOB_DESCRIPTION_SIZE)

    @field_validator("job_description")
    @classmethod
    def validate_job_description(cls, value: str) -> str:
        job_description = value.strip()
        if len(job_description) < 50:
            raise ValueError("Enter a job description with at least 50 characters.")
        return job_description


def get_resume_storage_path() -> Path:
    configured_path = os.getenv("RESUME_STORAGE_DIR")
    return Path(configured_path) if configured_path else Path(__file__).resolve().parents[1] / "data" / "uploads"


def _is_heading(line: str, section: str) -> bool:
    normalized = re.sub(r"[^a-z ]", "", line.casefold()).strip()
    return normalized in SECTION_NAMES[section]


def _extract_sections(text: str) -> dict[str, list[str]]:
    lines = [line.strip() for line in text.splitlines()]
    extracted: dict[str, list[str]] = {section: [] for section in SECTION_NAMES}
    current: str | None = None

    for line in lines:
        if not line:
            continue
        matching_section = next(
            (section for section in SECTION_NAMES if _is_heading(line, section)),
            None,
        )
        if matching_section:
            current = matching_section
            continue
        normalized = re.sub(r"[^a-z ]", "", line.casefold()).strip()
        if current and normalized in SECTION_ENDINGS:
            current = None
        if current:
            extracted[current].append(line)

    if extracted["skills"]:
        extracted["skills"] = [
            item.strip()
            for line in extracted["skills"]
            for item in re.split(r"[,;|•]", line)
            if item.strip()
        ]
    else:
        lowered_text = text.casefold()
        extracted["skills"] = [
            skill for skill in SKILL_TERMS if skill.casefold() in lowered_text
        ]
    return extracted


def extract_resume_details(text: str) -> dict[str, Any]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    name = None
    for line in lines[:8]:
        if (
            len(line) <= 80
            and re.search(r"[A-Za-z]", line)
            and not re.search(r"@|https?://|www\.|\d{5,}", line, re.IGNORECASE)
            and line.casefold() not in {"resume", "curriculum vitae", "cv"}
        ):
            name = line
            break

    email_match = re.search(
        r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", text, re.IGNORECASE
    )
    phone_match = re.search(r"(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}(?!\w)", text)
    sections = _extract_sections(text)
    return {
        "candidate_name": name,
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        **sections,
    }


def _extract_docx_text(path: Path) -> str:
    try:
        with zipfile.ZipFile(path) as archive:
            document_info = archive.getinfo("word/document.xml")
            if document_info.file_size > MAX_DOCX_XML_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail="The Word document contains too much text to analyze.",
                )
            with archive.open(document_info) as document:
                document_xml = document.read(MAX_DOCX_XML_SIZE + 1)
    except (zipfile.BadZipFile, KeyError, RuntimeError) as error:
        raise HTTPException(
            status_code=422,
            detail="The uploaded DOCX is corrupted or unreadable.",
        ) from error
    try:
        root = ET.fromstring(document_xml)
    except ET.ParseError as error:
        raise HTTPException(
            status_code=422,
            detail="The uploaded DOCX is corrupted or unreadable.",
        ) from error

    paragraphs = []
    for paragraph in root.iter():
        if paragraph.tag.endswith("}p"):
            parts = []
            for node in paragraph.iter():
                if node.tag.endswith("}t"):
                    parts.append(node.text or "")
                elif node.tag.endswith("}tab") or node.tag.endswith("}br"):
                    parts.append(" ")
            text = "".join(parts).strip()
            if text:
                paragraphs.append(text)
    extracted_text = "\n".join(paragraphs).strip()
    if not extracted_text:
        raise HTTPException(
            status_code=422,
            detail="No readable text was found in the Word document.",
        )
    return extracted_text


def _decode_resume(row: sqlite3.Row, include_text: bool = False) -> dict[str, Any]:
    analysis = json.loads(row["analysis_results"]) if row["analysis_results"] else {}
    if not isinstance(analysis, dict):
        analysis = {}
    content_score = analysis.pop("content_score", None)
    if "resume_score" in analysis and "profile" not in analysis:
        content_score = analysis
        analysis = {}
    if not isinstance(content_score, dict):
        content_score = score_resume(
            row["extracted_text"],
            {
                "skills": json.loads(row["skills"]),
                "education": json.loads(row["education"]),
                "experience": json.loads(row["experience"]),
                "projects": json.loads(row["projects"]),
                "certifications": json.loads(row["certifications"]),
            },
        )
    resume = {
        "id": row["id"],
        "original_filename": row["original_filename"],
        "candidate_name": row["candidate_name"],
        "email": row["email"],
        "phone": row["phone"],
        "skills": json.loads(row["skills"]),
        "education": json.loads(row["education"]),
        "experience": json.loads(row["experience"]),
        "projects": json.loads(row["projects"]),
        "certifications": json.loads(row["certifications"]),
        "uploaded_at": row["uploaded_at"],
        "processing_status": row["processing_status"],
        "size_bytes": row["file_size"],
        "analysis": analysis or None,
        "content_score": content_score,
        "analyzed_at": row["analyzed_at"],
        "ats_scan": json.loads(row["ats_scan_results"])
        if row["ats_scan_results"]
        else None,
        "ats_scanned_at": row["ats_scanned_at"],
    }
    if include_text:
        resume["extracted_text"] = row["extracted_text"]
    return resume


@contextmanager
def _connect() -> Iterator[sqlite3.Connection]:
    connection = _open_connection()
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def _open_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(get_database_path())
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@router.post("/upload", status_code=201)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    filename = (file.filename or "").replace("\\", "/").rsplit("/", 1)[-1].strip()
    filename = "".join(character for character in filename if character.isprintable())
    extension = Path(filename).suffix.casefold()
    if not filename or extension not in {".pdf", ".docx"}:
        raise HTTPException(status_code=415, detail="Only PDF and DOCX resume files are supported.")

    storage_dir = get_resume_storage_path()
    storage_dir.mkdir(parents=True, exist_ok=True)
    resume_id = str(uuid.uuid4())
    staging_path = storage_dir / f".{resume_id}.uploading"
    stored_path = storage_dir / f"{resume_id}{extension}"
    size_bytes = 0

    try:
        with staging_path.open("xb") as destination:
            while chunk := await file.read(CHUNK_SIZE):
                size_bytes += len(chunk)
                if size_bytes > MAX_RESUME_SIZE:
                    raise HTTPException(status_code=413, detail="Resume files must be 10 MB or smaller.")
                destination.write(chunk)
        if size_bytes == 0:
            raise HTTPException(status_code=422, detail="The uploaded resume is empty.")

        if extension == ".pdf":
            with staging_path.open("rb") as source:
                if source.read(5) != b"%PDF-":
                    raise HTTPException(status_code=415, detail="The uploaded file is not a valid PDF.")

            try:
                with pymupdf.open(stream=staging_path.read_bytes(), filetype="pdf") as document:
                    extracted_text = "\n".join(page.get_text() for page in document).strip()
            except (
                pymupdf.FileDataError,
                pymupdf.EmptyFileError,
                ValueError,
                RuntimeError,
            ) as error:
                raise HTTPException(status_code=422, detail="The uploaded PDF is corrupted or unreadable.") from error
            if not extracted_text:
                raise HTTPException(
                    status_code=422,
                    detail="No readable text was found in the PDF. Scanned PDFs require OCR and are not supported.",
                )
        else:
            extracted_text = _extract_docx_text(staging_path)

        details = extract_resume_details(extracted_text)
        analysis = score_resume(extracted_text, details)
        uploaded_at = datetime.now(timezone.utc).isoformat()
        os.replace(staging_path, stored_path)
        try:
            with _connect() as connection:
                connection.execute(
                    """
                    INSERT INTO resumes (
                        id, original_filename, stored_file_path, extracted_text, candidate_name,
                        email, phone, skills, education, experience, projects,
                        certifications, uploaded_at, processing_status, file_size, user_id,
                        analysis_results
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        resume_id,
                        filename,
                        str(stored_path.resolve()),
                        extracted_text,
                        details["candidate_name"],
                        details["email"],
                        details["phone"],
                        json.dumps(details["skills"]),
                        json.dumps(details["education"]),
                        json.dumps(details["experience"]),
                        json.dumps(details["projects"]),
                        json.dumps(details["certifications"]),
                        uploaded_at,
                        "processed",
                        size_bytes,
                        current_user["id"],
                        json.dumps({"content_score": analysis}, ensure_ascii=False),
                    ),
                )
        except sqlite3.Error:
            stored_path.unlink(missing_ok=True)
            raise

        return {
            "id": resume_id,
            "original_filename": filename,
            "candidate_name": details["candidate_name"],
            "email": details["email"],
            "phone": details["phone"],
            "skills": details["skills"],
            "education": details["education"],
            "experience": details["experience"],
            "projects": details["projects"],
            "certifications": details["certifications"],
            "uploaded_at": uploaded_at,
            "processing_status": "processed",
            "size_bytes": size_bytes,
            "extracted_text": extracted_text,
            "analysis": None,
            "content_score": analysis,
        }
    except HTTPException:
        raise
    except OSError:
        logger.exception("Could not save uploaded resume %s", filename)
        raise HTTPException(status_code=500, detail="The resume could not be saved.")
    except sqlite3.Error:
        logger.exception("Could not store uploaded resume %s in the database", filename)
        raise HTTPException(status_code=500, detail="The resume could not be stored.")
    finally:
        await file.close()
        staging_path.unlink(missing_ok=True)


@router.get("")
def list_resumes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    offset = (page - 1) * page_size
    try:
        with _connect() as connection:
            total = connection.execute(
                "SELECT COUNT(*) FROM resumes WHERE user_id = ?",
                (current_user["id"],),
            ).fetchone()[0]
            rows = connection.execute(
                """
                SELECT * FROM resumes
                WHERE user_id = ?
                ORDER BY uploaded_at DESC, id DESC
                LIMIT ? OFFSET ?
                """,
                (current_user["id"], page_size, offset),
            ).fetchall()
    except sqlite3.Error as error:
        logger.exception("Could not retrieve resume history")
        raise HTTPException(status_code=500, detail="Resume history is temporarily unavailable.") from error
    return {
        "items": [_decode_resume(row) for row in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{resume_id}")
def get_resume(
    resume_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _connect() as connection:
            row = connection.execute(
                "SELECT * FROM resumes WHERE id = ? AND user_id = ?",
                (resume_id, current_user["id"]),
            ).fetchone()
    except sqlite3.Error as error:
        logger.exception("Could not retrieve resume %s", resume_id)
        raise HTTPException(status_code=500, detail="Resume details are temporarily unavailable.") from error
    if row is None:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return _decode_resume(row, include_text=True)


@router.post("/{resume_id}/analyze")
async def analyze_resume(
    resume_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _connect() as connection:
            row = connection.execute(
                "SELECT extracted_text, candidate_name, skills, education, "
                "experience, projects, certifications, analysis_results "
                "FROM resumes WHERE id = ? AND user_id = ?",
                (resume_id, current_user["id"]),
            ).fetchone()
    except sqlite3.Error as error:
        logger.exception("Could not load resume %s for analysis", resume_id)
        raise HTTPException(status_code=500, detail="Resume analysis could not be started.") from error
    if row is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    try:
        analysis = await asyncio.to_thread(
            analyze_resume_with_ollama,
            row["extracted_text"],
            row["candidate_name"],
            json.loads(row["skills"]),
            json.loads(row["education"]),
        )
    except RuntimeError as error:
        logger.warning("Ollama analysis failed for resume %s: %s", resume_id, error)
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        logger.exception("Ollama returned unusable analysis for resume %s", resume_id)
        raise HTTPException(status_code=502, detail=str(error)) from error

    saved_results = json.loads(row["analysis_results"]) if row["analysis_results"] else {}
    saved_results = saved_results if isinstance(saved_results, dict) else {}
    content_score = saved_results.get("content_score")
    if not isinstance(content_score, dict):
        content_score = score_resume(
            row["extracted_text"],
            {
                "skills": json.loads(row["skills"]),
                "education": json.loads(row["education"]),
                "experience": json.loads(row["experience"]),
                "projects": json.loads(row["projects"]),
                "certifications": json.loads(row["certifications"]),
            },
        )

    analyzed_at = datetime.now(timezone.utc).isoformat()
    analysis["analyzed_at"] = analyzed_at
    try:
        with _connect() as connection:
            cursor = connection.execute(
                """
                UPDATE resumes
                SET academic_department = ?, academic_marks = ?, academic_year = ?,
                    analysis_results = ?, analyzed_at = ?, processing_status = ?
                WHERE id = ? AND user_id = ?
                """,
                (
                    analysis["profile"]["department"],
                    json.dumps(analysis["profile"]["academic_marks"]),
                    analysis["profile"]["academic_year"],
                    json.dumps({**analysis, "content_score": content_score}),
                    analyzed_at,
                    "analyzed",
                    resume_id,
                    current_user["id"],
                ),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Resume not found.")
    except sqlite3.Error as error:
        logger.exception("Could not store analysis for resume %s", resume_id)
        raise HTTPException(status_code=500, detail="Resume analysis could not be saved.") from error
    return {
        "id": resume_id,
        "analysis": analysis,
        "content_score": content_score,
        "processing_status": "analyzed",
    }


@router.post("/{resume_id}/ats-scan")
async def scan_resume_for_ats(
    resume_id: str,
    request: ATSScanRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    try:
        with _connect() as connection:
            row = connection.execute(
                "SELECT extracted_text, candidate_name FROM resumes WHERE id = ? AND user_id = ?",
                (resume_id, current_user["id"]),
            ).fetchone()
    except sqlite3.Error as error:
        logger.exception("Could not load resume %s for ATS scan", resume_id)
        raise HTTPException(status_code=500, detail="ATS scan could not be started.") from error
    if row is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    try:
        scan = await asyncio.to_thread(
            analyze_resume_for_ats,
            row["extracted_text"],
            row["candidate_name"],
            request.job_description,
        )
    except RuntimeError as error:
        logger.warning("Ollama ATS scan failed for resume %s: %s", resume_id, error)
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        logger.exception("Ollama returned unusable ATS scan for resume %s", resume_id)
        raise HTTPException(status_code=502, detail=str(error)) from error

    scanned_at = datetime.now(timezone.utc).isoformat()
    scan["scanned_at"] = scanned_at
    try:
        with _connect() as connection:
            cursor = connection.execute(
                """
                UPDATE resumes
                SET ats_scan_results = ?, ats_scanned_at = ?
                WHERE id = ? AND user_id = ?
                """,
                (json.dumps(scan), scanned_at, resume_id, current_user["id"]),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Resume not found.")
    except sqlite3.Error as error:
        logger.exception("Could not store ATS scan for resume %s", resume_id)
        raise HTTPException(status_code=500, detail="ATS scan could not be saved.") from error
    return {"id": resume_id, "ats_scan": scan}


@router.get("/{resume_id}/view")
def view_resume(
    resume_id: str,
    download: bool = Query(False),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> FileResponse:
    try:
        with _connect() as connection:
            row = connection.execute(
                "SELECT original_filename, stored_file_path FROM resumes "
                "WHERE id = ? AND user_id = ?",
                (resume_id, current_user["id"]),
            ).fetchone()
    except sqlite3.Error as error:
        logger.exception("Could not retrieve PDF path for resume %s", resume_id)
        raise HTTPException(status_code=500, detail="Resume file is temporarily unavailable.") from error
    if row is None:
        raise HTTPException(status_code=404, detail="Resume not found.")
    path = Path(row["stored_file_path"])
    if not path.is_file():
        raise HTTPException(status_code=404, detail="The original resume file is missing.")
    return FileResponse(
        path,
        media_type=(
            "application/pdf"
            if path.suffix.casefold() == ".pdf"
            else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ),
        filename=row["original_filename"],
        content_disposition_type="attachment" if download else "inline",
    )


@router.delete("/{resume_id}", status_code=204)
def delete_resume(
    resume_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> None:
    storage_dir = get_resume_storage_path().resolve()
    quarantine_path: Path | None = None
    connection = _open_connection()
    try:
        connection.execute("BEGIN IMMEDIATE")
        row = connection.execute(
            "SELECT stored_file_path FROM resumes WHERE id = ? AND user_id = ?",
            (resume_id, current_user["id"]),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Resume not found.")

        path = Path(row["stored_file_path"])
        if path.resolve().parent != storage_dir or path.suffix.casefold() not in {".pdf", ".docx"}:
            raise HTTPException(status_code=500, detail="The stored resume path is invalid.")
        if path.exists():
            quarantine_path = storage_dir / f".{resume_id}.deleting"
            os.replace(path, quarantine_path)

        connection.execute(
            "DELETE FROM resumes WHERE id = ? AND user_id = ?",
            (resume_id, current_user["id"]),
        )
        connection.commit()
    except HTTPException:
        connection.rollback()
        if quarantine_path and quarantine_path.exists():
            os.replace(quarantine_path, path)
        raise
    except (sqlite3.Error, OSError) as error:
        connection.rollback()
        if quarantine_path and quarantine_path.exists():
            try:
                os.replace(quarantine_path, path)
            except OSError:
                logger.exception("Could not restore resume file %s after delete failure", resume_id)
        logger.exception("Could not delete resume %s", resume_id)
        raise HTTPException(status_code=500, detail="The resume could not be deleted.") from error
    finally:
        connection.close()

    if quarantine_path and quarantine_path.exists():
        try:
            quarantine_path.unlink()
        except OSError:
            logger.exception("Could not remove deleted resume file %s", resume_id)
