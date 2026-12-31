# AI Resume Analyzer & Builder

This project contains a Next.js career workspace and a FastAPI backend for
authenticated resume analysis and resume creation.

## Frontend

- Next.js App Router with TypeScript
- Tailwind CSS and shadcn/ui
- Responsive dashboard with Overview, My Resume, and My Profile pages
- Backend-persisted PDF and DOCX resume upload, extraction, scoring, analysis, recommendations, preview, and delete
- A separate Resume Builder with saved drafts, local AI wording, three PDF templates, and live PDF preview/download
- Cookie-based registration, sign-in, and protected account pages
- Account profiles, profile pictures, and new resume uploads stored by the backend
- Time-based dashboard greetings and date display using Asia/Kolkata
- Existing DOCX files saved before backend DOCX support remain available in the originating browser

## Run locally

When opened as a trusted folder in VS Code, the workspace tasks in
`.vscode/tasks.json` start the frontend and backend in separate background
terminals. If VS Code asks whether to allow automatic tasks for this folder,
allow them. Open the frontend at [http://localhost:3000](http://localhost:3000);
new visitors are sent to the sign-in page. The backend is available at
[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).
You can also start both services manually with the commands below.

```powershell
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend

The FastAPI backend uses the configured SQLite database (default
`backend/data/app.db`) and stores uploaded resume files in `backend/data/uploads`.
To run it in a separate terminal:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cd ..
python -m uvicorn backend.main:app --reload
```

The API is available at [http://localhost:8000](http://localhost:8000), with
interactive documentation at [http://localhost:8000/docs](http://localhost:8000/docs)
and a SQLite-backed health check at [http://localhost:8000/health](http://localhost:8000/health).
Set `DATABASE_PATH` to override the SQLite database file location,
`RESUME_STORAGE_DIR` to override resume-file storage, and `FRONTEND_ORIGINS` to a
comma-separated list of allowed frontend origins. The frontend reads
`NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`) for backend calls.
Authentication uses an HttpOnly session cookie with a 14-day expiration and
defaults to SameSite=Lax. Set `AUTH_COOKIE_SECURE=true` when serving the API over HTTPS.
For a frontend and API on different sites, configure
`AUTH_COOKIE_SAMESITE=none` together with `AUTH_COOKIE_SECURE=true`; browser
third-party-cookie restrictions may still require hosting the API on a
same-site domain or behind a same-site reverse proxy.
Registration requires a name, unique email, password (at least eight
characters), department, college, and academic year. Passwords are stored as
scrypt hashes. Resume and Builder API records are scoped to the authenticated
user; existing records without an owner remain unassigned and are not shown to
accounts. Profile pictures accept PNG, JPEG, or WebP up to 5 MB and are stored
in `backend/data/profile-pictures` by default; `PROFILE_PICTURE_STORAGE_DIR`
can override that location.
Four-factor resume analysis uses Ollama's local chat API. Set `OLLAMA_BASE_URL`
(default `http://localhost:11434`), `OLLAMA_MODEL` (default `qwen2.5:1.5b`),
and optionally `OLLAMA_TIMEOUT_SECONDS` to configure the existing Ollama
installation. The selected model must be pulled in Ollama. The ATS scanner uses
the same local model and does not require an additional Python package.

API endpoints:

The authentication endpoints are:

- `POST /api/auth/register` — create an account.
- `POST /api/auth/login` — authenticate and set the HttpOnly session cookie.
- `POST /api/auth/logout` — revoke the current session.
- `GET /api/users/me` — read the signed-in user's profile.
- `PUT /api/users/me` — update account and structured career profile data.
- `POST /api/users/me/profile-picture` — upload the signed-in user's photo.
- `GET /api/users/me/profile-picture` — retrieve the signed-in user's photo.
- `PUT /api/users/me/password` — change the password; other active sessions are revoked.

The following resume and Builder API routes require that session cookie. They
only return or modify records owned by the signed-in user. Rows created before
account ownership was added remain unassigned and hidden.

- `POST /api/resumes/upload` — upload and process a PDF or DOCX (`file` multipart field; 10 MB maximum).
- `GET /api/resumes?page=1&page_size=12` — newest-first paginated history.
- `GET /api/resumes/{id}` — extracted details, full text, and content score.
- `POST /api/resumes/{id}/analyze` — extract four academic factors, generate
  recommendations with Ollama, and save the analysis.
- `POST /api/resumes/{id}/ats-scan` — compare the resume with a JSON
  `job_description` (50–20,000 characters), score supported qualifications,
  skills, and keywords, and save the scan.
- `GET /api/resumes/{id}/view` — view the saved PDF or DOCX (`?download=true` downloads it).
- `DELETE /api/resumes/{id}` — remove the database record and stored file.

PDF and DOCX resumes are stored by the backend and remain available after
restarts. Each upload receives a deterministic content score based on extracted
skills, education, experience, projects, certifications, achievements, resume
language, and text structure. The formatting estimate cannot assess visual
layout; scanned PDFs without extractable text still require OCR and are rejected
with an explicit error. Pre-existing DOCX browser records remain browser-local
and scoped to their uploading account.
Job recommendations use only department, skills, academic marks, and academic
year. Match percentages are computed by the API from those available factors
and role requirements; factors not present in the resume are excluded rather
than guessed.
ATS scores compare job requirements with evidence quotes verified against the
resume text. Qualifications, skills, and keywords are weighted 50%, 40%, and
10%; required items count twice as much as preferred items within each
category. Categories absent from the job description are excluded from the
overall score.

Resume Builder drafts are stored in the separate
`resume_builder_documents` SQLite table. The builder API is:

- `GET /api/builder/resumes` — list saved drafts.
- `POST /api/builder/resumes` — create a draft with `title`, `template`, and
  structured `data`.
- `GET /api/builder/resumes/{id}` — retrieve a saved draft and generated content.
- `PUT /api/builder/resumes/{id}` — save edits; changing source data invalidates
  generated wording until it is regenerated.
- `POST /api/builder/resumes/{id}/generate` — polish the supplied objective and
  experience, internship, and project descriptions with local Ollama.

The three ATS-friendly templates use a single-column layout. Preview and PDF
download use the same React PDF document component so template formatting and
pagination stay consistent. The builder retains candidate input separately,
and generated wording is validated against its source entry before it is saved.

## Static hosting

Static hosts such as GitHub Pages serve frontend assets only; they do not run
FastAPI or Ollama. Host those services separately, set
`NEXT_PUBLIC_API_BASE_URL` during the frontend build, and configure backend
CORS and secure session-cookie settings for the deployed site. Cross-site
cookies require `AUTH_COOKIE_SAMESITE=none` and `AUTH_COOKIE_SECURE=true`.
The authenticated application requires the API to be reachable from the browser.

## Project brief

The original project brief is available in
[`AI Resume Analyzer & Builder.pdf`](./AI%20Resume%20Analyzer%20%26%20Builder.pdf).
