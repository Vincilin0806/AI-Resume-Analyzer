import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import sqlite3
import uuid
from collections.abc import Iterator
from contextlib import closing, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.database import get_database_path


logger = logging.getLogger(__name__)
auth_router = APIRouter(prefix="/api/auth", tags=["authentication"])
users_router = APIRouter(prefix="/api/users", tags=["users"])
SESSION_COOKIE = "nextstep_session"
SESSION_DURATION = timedelta(days=14)
MAX_PROFILE_DATA_BYTES = 1_000_000
MAX_PROFILE_PICTURE_BYTES = 5 * 1024 * 1024
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PASSWORD_SCRYPT = {"n": 2**14, "r": 8, "p": 1, "dklen": 64}
PROFILE_PICTURE_TYPES = (
    (b"\x89PNG\r\n\x1a\n", ".png", "image/png"),
    (b"\xff\xd8\xff", ".jpg", "image/jpeg"),
    (b"RIFF", ".webp", "image/webp"),
)


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RegisterRequest(APIModel):
    full_name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    department: str = Field(min_length=1, max_length=160)
    college_name: str = Field(min_length=1, max_length=180)
    academic_year: str = Field(min_length=1, max_length=80)

    @field_validator("full_name", "department", "college_name", "academic_year")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("This field is required.")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().casefold()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class LoginRequest(APIModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().casefold()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class UserProfileUpdate(APIModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    email: str | None = Field(default=None, min_length=3, max_length=254)
    department: str | None = Field(default=None, min_length=1, max_length=160)
    college_name: str | None = Field(default=None, min_length=1, max_length=180)
    academic_year: str | None = Field(default=None, min_length=1, max_length=80)
    phone_number: str | None = Field(default=None, max_length=40)
    profile_data: dict[str, Any] | None = None

    @field_validator(
        "full_name",
        "department",
        "college_name",
        "academic_year",
        "phone_number",
    )
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip()

    @field_validator("email")
    @classmethod
    def normalize_optional_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip().casefold()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class ChangePasswordRequest(APIModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(get_database_path())
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@contextmanager
def _transaction() -> Iterator[sqlite3.Connection]:
    with closing(_connect()) as connection:
        try:
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, **PASSWORD_SCRYPT)
    return "scrypt${n}${r}${p}${salt}${digest}".format(
        n=PASSWORD_SCRYPT["n"],
        r=PASSWORD_SCRYPT["r"],
        p=PASSWORD_SCRYPT["p"],
        salt=salt.hex(),
        digest=digest.hex(),
    )


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n, r, p, salt_hex, digest_hex = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        parameters = {
            "n": int(n),
            "r": int(r),
            "p": int(p),
            "dklen": len(bytes.fromhex(digest_hex)),
        }
        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            **parameters,
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(digest, bytes.fromhex(digest_hex))


def _token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _empty_profile_data(
    full_name: str,
    email: str,
    department: str,
    college_name: str,
    academic_year: str,
) -> dict[str, Any]:
    return {
        "personal": {
            "fullName": full_name,
            "email": email,
            "phone": "",
            "location": "",
            "linkedinUrl": "",
            "githubUrl": "",
            "portfolioUrl": "",
        },
        "education": {
            "college": college_name,
            "degree": "",
            "specialization": department,
            "currentYear": academic_year,
            "graduationYear": "",
            "grade": "",
        },
        "professional": {
            "careerStatus": "",
            "currentRole": "",
            "yearsExperience": "",
            "preferredRole": "",
            "preferredLocation": "",
            "employmentTypes": [],
        },
        "skills": {"technical": [], "programming": [], "tools": [], "soft": []},
        "experience": [],
        "projects": [],
        "certifications": [],
        "languages": [],
        "summary": "",
    }


def _public_user(row: sqlite3.Row) -> dict[str, Any]:
    updated_at = row["updated_at"]
    profile_picture_url = (
        f"/api/users/me/profile-picture?v={updated_at}"
        if row["profile_picture_path"]
        else None
    )
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "email": row["email"],
        "department": row["department"],
        "college_name": row["college_name"],
        "academic_year": row["academic_year"],
        "phone_number": row["phone_number"],
        "profile_picture_url": profile_picture_url,
        "profile_data": json.loads(row["profile_data"]),
        "created_at": row["created_at"],
        "updated_at": updated_at,
    }


def get_current_user(request: Request) -> dict[str, Any]:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    now = _now().isoformat()
    try:
        with _transaction() as connection:
            row = connection.execute(
                """
                SELECT users.*
                FROM user_sessions
                JOIN users ON users.id = user_sessions.user_id
                WHERE user_sessions.token_hash = ? AND user_sessions.expires_at > ?
                """,
                (_token_digest(token), now),
            ).fetchone()
            connection.execute(
                "DELETE FROM user_sessions WHERE expires_at <= ?", (now,)
            )
    except sqlite3.Error as error:
        logger.exception("Could not validate the current user session")
        raise HTTPException(
            status_code=500, detail="Your session could not be verified."
        ) from error
    if row is None:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in.")
    return dict(row)


def _session_cookie_settings() -> tuple[bool, str]:
    secure_cookie = os.getenv("AUTH_COOKIE_SECURE", "false").strip().casefold() in {
        "1",
        "true",
        "yes",
    }
    same_site = os.getenv("AUTH_COOKIE_SAMESITE", "lax").strip().casefold()
    if same_site not in {"lax", "strict", "none"}:
        raise RuntimeError("AUTH_COOKIE_SAMESITE must be lax, strict, or none.")
    if same_site == "none" and not secure_cookie:
        raise RuntimeError("AUTH_COOKIE_SECURE=true is required with SameSite=None.")
    return secure_cookie, same_site


def _set_session_cookie(response: Response, token: str) -> None:
    secure_cookie, same_site = _session_cookie_settings()
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(SESSION_DURATION.total_seconds()),
        httponly=True,
        secure=secure_cookie,
        samesite=same_site,
        path="/",
    )


@auth_router.post("/register", status_code=201)
def register_user(request: RegisterRequest) -> dict[str, Any]:
    user_id = str(uuid.uuid4())
    now = _now().isoformat()
    profile_data = _empty_profile_data(
        request.full_name,
        request.email,
        request.department,
        request.college_name,
        request.academic_year,
    )
    try:
        with _transaction() as connection:
            connection.execute(
                """
                INSERT INTO users (
                    id, full_name, email, password_hash, department, college_name,
                    academic_year, phone_number, profile_data, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)
                """,
                (
                    user_id,
                    request.full_name,
                    request.email,
                    _hash_password(request.password),
                    request.department,
                    request.college_name,
                    request.academic_year,
                    json.dumps(profile_data, ensure_ascii=False),
                    now,
                    now,
                ),
            )
            row = connection.execute(
                "SELECT * FROM users WHERE id = ?", (user_id,)
            ).fetchone()
    except sqlite3.IntegrityError as error:
        if "users.email" in str(error).casefold() or "unique constraint" in str(error).casefold():
            raise HTTPException(
                status_code=409, detail="An account with this email already exists."
            ) from error
        logger.exception("Could not register a user")
        raise HTTPException(status_code=500, detail="The account could not be created.") from error
    except sqlite3.Error as error:
        logger.exception("Could not store a new user account")
        raise HTTPException(status_code=500, detail="The account could not be created.") from error
    return _public_user(row)


@auth_router.post("/login")
def login_user(request: LoginRequest, response: Response) -> dict[str, Any]:
    try:
        with _transaction() as connection:
            row = connection.execute(
                "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
                (request.email,),
            ).fetchone()
            if row is None or not _verify_password(request.password, row["password_hash"]):
                raise HTTPException(
                    status_code=401, detail="Email or password is incorrect."
                )
            token = secrets.token_urlsafe(32)
            now = _now()
            connection.execute(
                """
                INSERT INTO user_sessions (token_hash, user_id, expires_at, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (
                    _token_digest(token),
                    row["id"],
                    (now + SESSION_DURATION).isoformat(),
                    now.isoformat(),
                ),
            )
    except HTTPException:
        raise
    except sqlite3.Error as error:
        logger.exception("Could not create a user session")
        raise HTTPException(status_code=500, detail="Sign in is temporarily unavailable.") from error
    _set_session_cookie(response, token)
    return _public_user(row)


@auth_router.post("/logout")
def logout_user(request: Request, response: Response) -> dict[str, str]:
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        try:
            with _transaction() as connection:
                connection.execute(
                    "DELETE FROM user_sessions WHERE token_hash = ?",
                    (_token_digest(token),),
                )
        except sqlite3.Error as error:
            logger.exception("Could not revoke the current user session")
            raise HTTPException(
                status_code=500, detail="Sign out could not be completed."
            ) from error
    secure_cookie, same_site = _session_cookie_settings()
    response.delete_cookie(
        SESSION_COOKIE,
        httponly=True,
        secure=secure_cookie,
        samesite=same_site,
        path="/",
    )
    return {"message": "Signed out."}


@users_router.get("/me")
def get_my_profile(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    return _public_user(current_user)


@users_router.put("/me")
def update_my_profile(
    request: UserProfileUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    changes = request.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=422, detail="Provide at least one profile field to update.")
    if any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Profile fields cannot be null.")

    user_id = current_user["id"]
    try:
        with _transaction() as connection:
            row = connection.execute(
                "SELECT * FROM users WHERE id = ?", (user_id,)
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=401, detail="Please sign in to continue.")
            values = {
                "full_name": row["full_name"],
                "email": row["email"],
                "department": row["department"],
                "college_name": row["college_name"],
                "academic_year": row["academic_year"],
                "phone_number": row["phone_number"],
            }
            values.update(
                {
                    key: value.strip() if isinstance(value, str) else value
                    for key, value in changes.items()
                    if key in values
                }
            )
            profile_data = json.loads(row["profile_data"])
            if "profile_data" in changes:
                profile_data = changes["profile_data"]
                encoded_profile = json.dumps(profile_data, ensure_ascii=False)
                if len(encoded_profile.encode("utf-8")) > MAX_PROFILE_DATA_BYTES:
                    raise HTTPException(status_code=413, detail="Profile data is too large.")
                personal = profile_data.get("personal")
                education = profile_data.get("education")
                if isinstance(personal, dict):
                    for key, profile_key in (
                        ("full_name", "fullName"),
                        ("email", "email"),
                        ("phone_number", "phone"),
                    ):
                        if key not in changes and isinstance(personal.get(profile_key), str):
                            values[key] = personal[profile_key].strip()
                if isinstance(education, dict):
                    for key, profile_key in (
                        ("college_name", "college"),
                        ("department", "specialization"),
                        ("academic_year", "currentYear"),
                    ):
                        if key not in changes and isinstance(education.get(profile_key), str):
                            values[key] = education[profile_key].strip()
            for key in ("full_name", "email", "department", "college_name", "academic_year"):
                if not values[key]:
                    raise HTTPException(
                        status_code=422,
                        detail=f"{key.replace('_', ' ').capitalize()} is required.",
                    )
            if not EMAIL_PATTERN.fullmatch(values["email"].casefold()):
                raise HTTPException(status_code=422, detail="Enter a valid email address.")
            personal = profile_data.setdefault("personal", {})
            education = profile_data.setdefault("education", {})
            if isinstance(personal, dict):
                personal.update(
                    {
                        "fullName": values["full_name"],
                        "email": values["email"],
                        "phone": values["phone_number"],
                    }
                )
            if isinstance(education, dict):
                education.update(
                    {
                        "college": values["college_name"],
                        "specialization": values["department"],
                        "currentYear": values["academic_year"],
                    }
                )
            encoded_profile = json.dumps(profile_data, ensure_ascii=False)
            if len(encoded_profile.encode("utf-8")) > MAX_PROFILE_DATA_BYTES:
                raise HTTPException(status_code=413, detail="Profile data is too large.")
            updated_at = _now().isoformat()
            connection.execute(
                """
                UPDATE users
                SET full_name = ?, email = ?, department = ?, college_name = ?,
                    academic_year = ?, phone_number = ?, profile_data = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    values["full_name"],
                    values["email"],
                    values["department"],
                    values["college_name"],
                    values["academic_year"],
                    values["phone_number"],
                    encoded_profile,
                    updated_at,
                    user_id,
                ),
            )
            updated_row = connection.execute(
                "SELECT * FROM users WHERE id = ?", (user_id,)
            ).fetchone()
    except HTTPException:
        raise
    except sqlite3.IntegrityError as error:
        if "unique constraint" in str(error).casefold():
            raise HTTPException(
                status_code=409, detail="An account with this email already exists."
            ) from error
        logger.exception("Could not update profile for user %s", user_id)
        raise HTTPException(status_code=500, detail="Your profile could not be updated.") from error
    except (sqlite3.Error, TypeError, ValueError) as error:
        logger.exception("Could not update profile for user %s", user_id)
        raise HTTPException(status_code=500, detail="Your profile could not be updated.") from error
    return _public_user(updated_row)


@users_router.post("/me/profile-picture")
async def upload_profile_picture(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    contents = await file.read(MAX_PROFILE_PICTURE_BYTES + 1)
    await file.close()
    if len(contents) > MAX_PROFILE_PICTURE_BYTES:
        raise HTTPException(status_code=413, detail="Profile pictures must be 5 MB or smaller.")
    image_type = next(
        (
            (extension, media_type)
            for signature, extension, media_type in PROFILE_PICTURE_TYPES
            if contents.startswith(signature)
            and (extension != ".webp" or contents[8:12] == b"WEBP")
        ),
        None,
    )
    if image_type is None:
        raise HTTPException(
            status_code=415, detail="Upload a valid PNG, JPEG, or WebP profile picture."
        )

    storage_dir = Path(
        os.getenv(
            "PROFILE_PICTURE_STORAGE_DIR",
            str(Path(__file__).resolve().parents[1] / "data" / "profile-pictures"),
        )
    )
    filename = f"{uuid.uuid4()}{image_type[0]}"
    staging_path = storage_dir / f".{filename}.uploading"
    stored_path = storage_dir / filename
    try:
        storage_dir.mkdir(parents=True, exist_ok=True)
        with staging_path.open("xb") as destination:
            destination.write(contents)
        os.replace(staging_path, stored_path)
        with _transaction() as connection:
            connection.execute(
                "UPDATE users SET profile_picture_path = ?, updated_at = ? WHERE id = ?",
                (filename, _now().isoformat(), current_user["id"]),
            )
            updated_row = connection.execute(
                "SELECT * FROM users WHERE id = ?", (current_user["id"],)
            ).fetchone()
            if updated_row is None:
                raise HTTPException(status_code=401, detail="Please sign in to continue.")
    except HTTPException:
        stored_path.unlink(missing_ok=True)
        raise
    except (OSError, sqlite3.Error) as error:
        staging_path.unlink(missing_ok=True)
        stored_path.unlink(missing_ok=True)
        logger.exception("Could not save profile picture for user %s", current_user["id"])
        raise HTTPException(status_code=500, detail="The profile picture could not be saved.") from error
    return _public_user(updated_row)


@users_router.get("/me/profile-picture")
def get_profile_picture(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> FileResponse:
    filename = current_user["profile_picture_path"]
    if not filename or Path(filename).name != filename:
        raise HTTPException(status_code=404, detail="No profile picture has been uploaded.")
    storage_dir = Path(
        os.getenv(
            "PROFILE_PICTURE_STORAGE_DIR",
            str(Path(__file__).resolve().parents[1] / "data" / "profile-pictures"),
        )
    ).resolve()
    image_path = (storage_dir / filename).resolve()
    if image_path.parent != storage_dir or not image_path.is_file():
        raise HTTPException(status_code=404, detail="The profile picture is unavailable.")
    media_type = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".webp": "image/webp",
    }.get(image_path.suffix.casefold())
    if media_type is None:
        raise HTTPException(status_code=404, detail="The profile picture is unavailable.")
    return FileResponse(image_path, media_type=media_type)


@users_router.put("/me/password")
def change_my_password(
    body: ChangePasswordRequest,
    http_request: Request,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, str]:
    if not _verify_password(body.current_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if hmac.compare_digest(body.current_password, body.new_password):
        raise HTTPException(
            status_code=422, detail="Choose a new password different from your current password."
        )
    session_cookie = http_request.cookies.get(SESSION_COOKIE)
    current_session_hash = _token_digest(session_cookie) if session_cookie else None
    try:
        with _transaction() as connection:
            connection.execute(
                "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
                (_hash_password(body.new_password), _now().isoformat(), current_user["id"]),
            )
            if current_session_hash:
                connection.execute(
                    "DELETE FROM user_sessions WHERE user_id = ? AND token_hash != ?",
                    (current_user["id"], current_session_hash),
                )
            else:
                connection.execute(
                    "DELETE FROM user_sessions WHERE user_id = ?",
                    (current_user["id"],),
                )
    except sqlite3.Error as error:
        logger.exception("Could not change password for user %s", current_user["id"])
        raise HTTPException(status_code=500, detail="Your password could not be changed.") from error
    return {"message": "Password changed. Other active sessions have been signed out."}
