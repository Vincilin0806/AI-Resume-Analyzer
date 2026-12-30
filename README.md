# AI Resume Analyzer & Builder

The current workspace contains the Next.js frontend for an AI-assisted resume
analyzer and builder.

## Frontend

- Next.js App Router with TypeScript
- Tailwind CSS and shadcn/ui
- Responsive dashboard with Overview, My Resume, and My Profile pages
- PDF and DOCX resume upload, preview, download, and delete
- Resume files and structured profile data are currently stored in the browser
  (IndexedDB and localStorage respectively)

## Run locally

```powershell
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend

The FastAPI backend provides authentication, resume analysis, ATS scanning, and
resume-building APIs.

To run it locally in PowerShell:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python -m uvicorn backend.main:app --reload
```

The API is available at [http://localhost:8000](http://localhost:8000), with
interactive documentation at [http://localhost:8000/docs](http://localhost:8000/docs).

## Project brief

The original project brief is available in
[`AI Resume Analyzer & Builder.pdf`](./AI%20Resume%20Analyzer%20%26%20Builder.pdf).
