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

## Backend integration

No Python backend source or Ollama API configuration is present in this
workspace. The frontend currently has no server-backed resume analysis. Add the
backend/API configuration before enabling real resume extraction and Ollama
analysis.

## Project brief

The original project brief is available in
[`AI Resume Analyzer & Builder.pdf`](./AI%20Resume%20Analyzer%20%26%20Builder.pdf).
