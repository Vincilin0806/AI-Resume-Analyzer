# Nextstep frontend

This Next.js app contains the authenticated dashboard, profile editor, resume
analyzer, and resume builder. It calls the FastAPI backend for account data,
resume uploads, AI analysis, ATS scans, and saved builder drafts.

Run the backend and frontend using the setup in the repository
[README](../README.md). The frontend defaults to `http://localhost:8000` for
the API; set `NEXT_PUBLIC_API_BASE_URL` when using a separately hosted backend.

Static hosts such as GitHub Pages serve the frontend only. Authentication and
resume features require a reachable FastAPI service; the static host does not
run that backend or Ollama.
