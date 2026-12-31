"use client";

import {
  AlertCircle,
  Check,
  Download,
  Eye,
  FileText,
  FileUp,
  LoaderCircle,
  Plus,
  ScanSearch,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import WorkspacePageShell from "@/components/workspace-page-shell";
import DocxPreview from "@/components/docx-preview";
import { useAuth } from "@/lib/auth-context";
import {
  deleteResume,
  analyzeResume,
  getResumeDetails,
  getResumeFileUrl,
  listResumes,
  scanResumeForATS,
  uploadResume,
  type ATSScanReport,
  type StoredResume,
  type ResumeAnalysis,
} from "@/lib/resume-service";
import ResumeAnalysisResults from "@/components/resume-analysis-results";
import ATSScanResults from "@/components/ats-scan-results";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ".pdf,.docx";
const PAGE_SIZE = 12;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function ResumePreview({
  resume,
  onClose,
}: {
  resume: StoredResume;
  onClose: () => void;
}) {
  const pdfFrameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (resume.format !== "PDF") return;
    const frame = pdfFrameRef.current;
    const objectUrl = resume.blob ? URL.createObjectURL(resume.blob) : null;
    if (frame) {
      frame.src = objectUrl ?? getResumeFileUrl(resume.id);
    }
    return () => {
      if (frame) frame.removeAttribute("src");
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [resume]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#082f32]/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-preview-title"
    >
      <div className="flex h-[min(90vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e9efeb] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f4ed] text-[#247b67]">
              <FileText size={17} />
            </span>
            <div className="min-w-0">
              <h2 id="resume-preview-title" className="truncate text-sm font-semibold text-[#214647]">
                {resume.name}
              </h2>
              <p className="mt-0.5 text-[10px] text-[#82918c]">{resume.format} preview</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#668079] hover:bg-[#f1f8f4]"
            aria-label="Close preview"
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {resume.format === "PDF" ? (
            <iframe
              ref={pdfFrameRef}
              title={`Preview of ${resume.name}`}
              className="min-h-0 flex-1 bg-[#edf4f0]"
            />
          ) : (
            <DocxPreview resume={resume} />
          )}
          {resume.details && (
            <aside className="max-h-[40%] shrink-0 overflow-y-auto border-t border-[#e9efeb] p-4 text-xs text-[#526c62] md:max-h-none md:w-80 md:border-l md:border-t-0">
              <h3 className="text-sm font-semibold text-[#214647]">Extracted details</h3>
              <dl className="mt-3 space-y-2">
                <div><dt className="font-semibold">Candidate</dt><dd>{resume.details.candidate_name || "Not detected"}</dd></div>
                <div><dt className="font-semibold">Email</dt><dd>{resume.details.email || "Not detected"}</dd></div>
                <div><dt className="font-semibold">Phone</dt><dd>{resume.details.phone || "Not detected"}</dd></div>
              </dl>
              {(["skills", "education", "experience", "projects", "certifications"] as const).map((field) => (
                <section key={field} className="mt-3">
                  <h4 className="font-semibold capitalize">{field}</h4>
                  {resume.details?.[field].length ? (
                    <ul className="mt-1 list-inside list-disc space-y-1">
                      {resume.details[field].map((item, index) => <li key={`${field}-${index}`}>{item}</li>)}
                    </ul>
                  ) : <p className="mt-1 text-[#82918c]">Not detected</p>}
                </section>
              ))}
              {resume.details.extracted_text && (
                <details className="mt-4">
                  <summary className="cursor-pointer font-semibold">Complete extracted text</summary>
                  <pre className="mt-2 whitespace-pre-wrap font-sans leading-5">{resume.details.extracted_text}</pre>
                </details>
              )}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResumePage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [totalResumes, setTotalResumes] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<StoredResume | null>(null);
  const [analysisView, setAnalysisView] = useState<{
    resumeId: string;
    title: string;
    analysis: ResumeAnalysis;
  } | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [atsScanTargetId, setAtsScanTargetId] = useState<string | null>(null);
  const [atsJobDescription, setAtsJobDescription] = useState("");
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [atsView, setAtsView] = useState<{
    resumeId: string;
    title: string;
    report: ATSScanReport;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoredResume | null>(null);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshResumes = useCallback(async (requestedPage: number) => {
    if (!user) throw new Error("Please sign in to view your resume history.");
    const saved = await listResumes(user.id, requestedPage, PAGE_SIZE);
    setResumes(saved.items);
    setServerTotal(saved.serverTotal);
    setTotalResumes(saved.total);
    const mostRecentAnalysis = saved.items.find((resume) => resume.analysis);
    if (mostRecentAnalysis?.analysis) {
      setAnalysisView({
        resumeId: mostRecentAnalysis.id,
        title: mostRecentAnalysis.name,
        analysis: mostRecentAnalysis.analysis,
      });
    }
    const mostRecentATSScan = saved.items.find((resume) => resume.atsScan);
    if (mostRecentATSScan?.atsScan) {
      setAtsView({
        resumeId: mostRecentATSScan.id,
        title: mostRecentATSScan.name,
        report: mostRecentATSScan.atsScan,
      });
    }
    setPage(saved.page);
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    listResumes(user.id, 1, PAGE_SIZE)
      .then((saved) => {
        if (active) {
          setResumes(saved.items);
          setServerTotal(saved.serverTotal);
          setTotalResumes(saved.total);
          const mostRecentATSScan = saved.items.find((resume) => resume.atsScan);
          if (mostRecentATSScan?.atsScan) {
            setAtsView({
              resumeId: mostRecentATSScan.id,
              title: mostRecentATSScan.name,
              report: mostRecentATSScan.atsScan,
            });
          }
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load saved resumes.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const uploadFiles = async (fileList: FileList | File[]) => {
    setError("");
    setNotice("");
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const valid: Array<{ file: File; extension: "pdf" | "docx" }> = [];
    const issues: string[] = [];
    for (const file of files) {
      const extension = file.name.toLowerCase().split(".").pop();
      if (extension !== "pdf" && extension !== "docx") {
        issues.push(`${file.name}: only PDF and DOCX files are supported.`);
        continue;
      }
      if (file.size === 0) {
        issues.push(`${file.name}: the file is empty.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        issues.push(`${file.name}: files must be 10 MB or smaller.`);
        continue;
      }
      if (extension === "pdf" && !(await file.slice(0, 1024).text()).includes("%PDF-")) {
        issues.push(`${file.name}: the file does not contain a valid PDF signature.`);
        continue;
      }
      if (extension === "docx") {
        const signature = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0);
        if (signature !== 0x504b0304) {
          issues.push(`${file.name}: the file does not contain a valid DOCX signature.`);
          continue;
        }
      }
      if (
        extension === "pdf" &&
        file.type &&
        file.type !== "application/pdf" &&
        file.type !== "application/octet-stream"
      ) {
        issues.push(`${file.name}: the file content does not match the PDF extension.`);
        continue;
      }
      if (
        extension === "docx" &&
        file.type &&
        file.type !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document" &&
        file.type !== "application/octet-stream"
      ) {
        issues.push(`${file.name}: the file content does not match the DOCX extension.`);
        continue;
      }
      valid.push({ file, extension });
    }

    if (valid.length === 0) {
      if (issues.length > 0) setError(issues.join(" "));
      return;
    }

    setBusy(true);
    let savedCount = 0;
    try {
      for (const { file } of valid) {
        try {
          await uploadResume(file);
          savedCount += 1;
        } catch (cause) {
          issues.push(`${file.name}: ${cause instanceof Error ? cause.message : "Upload failed."}`);
        }
      }
      if (savedCount > 0) {
        await refreshResumes(1);
        setNotice(`${savedCount} resume${savedCount === 1 ? "" : "s"} uploaded successfully.`);
      }
      if (issues.length > 0) setError(issues.join(" "));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not refresh resume history.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const downloadResume = (resume: StoredResume) => {
    const url = resume.blob
      ? URL.createObjectURL(resume.blob)
      : getResumeFileUrl(resume.id, true);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = resume.name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    if (resume.blob) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const openResume = async (resume: StoredResume) => {
    setError("");
    try {
      setPreview(
        resume.source === "backend" ? await getResumeDetails(resume.id) : resume,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load resume details.");
    }
  };

  const runAnalysis = async (resume: StoredResume) => {
    setAnalyzingId(resume.id);
    setError("");
    setNotice("");
    try {
      const analysis = await analyzeResume(resume.id);
      setAnalysisView({ resumeId: resume.id, title: resume.name, analysis });
      await refreshResumes(page);
      setNotice(`Four-factor analysis completed for ${resume.name}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not analyze this resume.");
    } finally {
      setAnalyzingId(null);
    }
  };

  const runATSScan = async (resume: StoredResume) => {
    setScanningId(resume.id);
    setError("");
    setNotice("");
    try {
      const report = await scanResumeForATS(resume.id, atsJobDescription);
      setAtsView({ resumeId: resume.id, title: resume.name, report });
      setAtsScanTargetId(null);
      setAtsJobDescription("");
      await refreshResumes(page);
      setNotice(`ATS scan completed for ${resume.name}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not scan this resume.");
    } finally {
      setScanningId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      if (!user) throw new Error("Please sign in before deleting a resume.");
      await deleteResume(deleteTarget.id, deleteTarget.source, user.id);
      const nextPage =
        deleteTarget.source === "backend" &&
        page > 1 &&
        serverTotal - 1 <= (page - 1) * PAGE_SIZE
          ? page - 1
          : page;
      await refreshResumes(nextPage);
      setNotice(`${deleteTarget.name} was deleted.`);
      setDeleteTarget(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the resume.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <WorkspacePageShell active="resume">
      <div className="mx-auto max-w-[1180px] space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
              Career workspace
            </p>
            <h1 className="mt-1.5 text-[27px] font-semibold tracking-[-0.045em] text-[#153d3f]">
              My Resume
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-6 text-[#82918c]">
              Keep your resumes together, review a file, or add a new version.
            </p>
          </div>
          <span className="rounded-full border border-[#dcebe3] bg-white px-3 py-1.5 text-[11px] font-medium text-[#55746b]">
            {totalResumes} {totalResumes === 1 ? "file" : "files"}
          </span>
        </div>

        {notice && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-[#cce8d8] bg-[#eff9f2] px-4 py-3 text-sm text-[#327653]">
            <Check size={17} className="mt-0.5 shrink-0" />
            <p>{notice}</p>
            <button type="button" className="ml-auto text-[#4c8067] hover:text-[#194e38]" onClick={() => setNotice("")} aria-label="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        )}
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#f1d4ce] bg-[#fff4f1] px-4 py-3 text-sm text-[#9b423b]">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button type="button" className="ml-auto text-[#9b625a] hover:text-[#79332e]" onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}

        <section
          aria-label="Upload resumes"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setDragging(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void uploadFiles(event.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors sm:p-9 ${
            dragging
              ? "border-[#238d78] bg-[#e8f7ef]"
              : "border-[#cfe3d9] bg-white hover:border-[#93c5ae]"
          }`}
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#e6f4ed] text-[#27816a]">
            {busy ? <LoaderCircle size={22} className="animate-spin" /> : <UploadCloud size={22} />}
          </span>
          <h2 className="mt-3 text-base font-semibold text-[#214647]">
            {busy ? "Uploading and processing…" : "Upload a resume"}
          </h2>
          <p className="mt-1.5 text-sm text-[#7d8d85]">
            PDF and DOCX resumes are extracted, scored, and saved to your account.
          </p>
          <p className="mt-2 text-[11px] text-[#9aa8a2]">PDF or DOCX · 10 MB maximum per file</p>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES}
            multiple
            className="sr-only"
            aria-label="Choose PDF or DOCX resume files"
            onChange={(event) => {
              if (event.currentTarget.files) void uploadFiles(event.currentTarget.files);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#096862] disabled:cursor-wait disabled:opacity-60"
          >
            <FileUp size={16} /> Browse files
          </button>
          {busy && (
            <div className="mx-auto mt-4 h-1.5 max-w-xs overflow-hidden rounded-full bg-[#e8f1eb]" role="progressbar" aria-label="Uploading and processing resumes">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-[#32a184]" />
            </div>
          )}
        </section>

        <section aria-labelledby="uploaded-resumes-title">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 id="uploaded-resumes-title" className="text-base font-semibold text-[#214647]">
                Uploaded resumes
              </h2>
              <p className="mt-1 text-xs text-[#87958f]">New PDF and DOCX uploads are stored and analyzed by your account.</p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#e7efea] bg-white py-12 text-sm text-[#768780]">
              <LoaderCircle size={17} className="animate-spin" /> Loading saved resumes…
            </div>
          ) : resumes.length === 0 ? (
            <div className="rounded-2xl border border-[#e7efea] bg-white px-5 py-12 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f0f7f3] text-[#558475]">
                <FileText size={22} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-[#214647]">No resumes uploaded yet</h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#82918c]">
                Upload your first resume to keep it ready for review and your next application.
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white hover:bg-[#096862]"
              >
                <Plus size={15} /> Upload your first resume
              </button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {resumes.map((resume) => (
                <article key={resume.id} className="rounded-2xl border border-[#e7efea] bg-white p-4 shadow-[0_2px_8px_rgba(30,75,60,0.025)] transition-shadow hover:shadow-md">
                  <div className="flex items-start gap-3">
                    <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                      resume.format === "PDF" ? "bg-[#fff0ee] text-[#c65b51]" : "bg-[#eaf0ff] text-[#5873b7]"
                    }`}>
                      <FileText size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-[#2c4b47]" title={resume.name}>{resume.name}</h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#87958f]">
                        <span className="rounded-md bg-[#f3f7f4] px-1.5 py-0.5 font-semibold text-[#5d776d]">{resume.format}</span>
                        {resume.candidateName && <span>{resume.candidateName}</span>}
                        {resume.processingStatus && <span className="capitalize">{resume.processingStatus}</span>}
                        <span>{formatBytes(resume.size)}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={resume.uploadedAt}>{formatDate(resume.uploadedAt)}</time>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-[#edf1ee] pt-3">
                    <button type="button" onClick={() => void openResume(resume)} className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#edf7f1] text-[11px] font-semibold text-[#247b67] transition-colors hover:bg-[#e1f1e8]">
                      <Eye size={14} /> View
                    </button>
                    <button type="button" onClick={() => downloadResume(resume)} className="flex size-8 items-center justify-center rounded-lg border border-[#e5ede8] text-[#5f7c70] transition-colors hover:bg-[#f2f8f4]" aria-label={`Download ${resume.name}`} title="Download">
                      <Download size={15} />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(resume)} className="flex size-8 items-center justify-center rounded-lg border border-[#f0e2e0] text-[#b66b61] transition-colors hover:bg-[#fff3f1]" aria-label={`Delete ${resume.name}`} title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {resume.contentScore && (
                    <section
                      className="mt-3 rounded-xl bg-[#f3faf6] p-3"
                      aria-label={`${resume.name} content score`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#315d4d]">
                          Content-based resume score
                        </span>
                        <span className="text-sm font-bold text-[#195d51]">
                          {resume.contentScore.resume_score}/100
                        </span>
                      </div>
                      <p className="mt-1 text-[9px] leading-4 text-[#71877b]">
                        {resume.contentScore.scoring_note}
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                        {resume.contentScore.score_breakdown.map((item) => (
                          <span
                            key={item.category}
                            className="text-[9px] text-[#60766d]"
                          >
                            {item.category}: {item.score}%
                          </span>
                        ))}
                      </div>
                      {resume.contentScore.feedback.slice(0, 2).map((tip) => (
                        <p key={tip} className="mt-2 text-[9px] leading-4 text-[#6e7c72]">
                          {tip}
                        </p>
                      ))}
                    </section>
                  )}
                  {resume.source === "backend" && (
                    <>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={analyzingId !== null || scanningId !== null}
                          onClick={() => void runAnalysis(resume)}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#0d7771] text-[11px] font-semibold text-white transition-colors hover:bg-[#096862] disabled:cursor-wait disabled:opacity-60"
                        >
                          {analyzingId === resume.id ? (
                            <LoaderCircle size={14} className="animate-spin" />
                          ) : (
                            <Sparkles size={14} />
                          )}
                          {analyzingId === resume.id
                            ? "Analyzing…"
                            : resume.analysis
                              ? "Re-analyze"
                              : "Analyze Resume"}
                        </button>
                        <button
                          type="button"
                          disabled={analyzingId !== null || scanningId !== null}
                          onClick={() => {
                            setAtsScanTargetId((current) =>
                              current === resume.id ? null : resume.id,
                            );
                            setAtsJobDescription("");
                          }}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#dcebe3] bg-[#f7fbf9] text-[11px] font-semibold text-[#247b67] transition-colors hover:bg-[#edf7f1] disabled:cursor-wait disabled:opacity-60"
                        >
                          <ScanSearch size={14} />
                          ATS Scanner
                          {resume.atsScan && (
                            <span className="rounded-full bg-[#e1f1e8] px-1.5 py-0.5 text-[9px]">
                              {resume.atsScan.overall_score}%
                            </span>
                          )}
                        </button>
                      </div>
                      {atsScanTargetId === resume.id && (
                        <form
                          className="mt-3 space-y-2 rounded-xl border border-[#e7efea] bg-[#fbfdfc] p-3"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void runATSScan(resume);
                          }}
                        >
                          <label
                            htmlFor={`job-description-${resume.id}`}
                            className="block text-[11px] font-semibold text-[#31584d]"
                          >
                            Paste the target job description
                          </label>
                          <textarea
                            id={`job-description-${resume.id}`}
                            value={atsJobDescription}
                            onChange={(event) => setAtsJobDescription(event.target.value)}
                            minLength={50}
                            maxLength={20000}
                            required
                            rows={5}
                            placeholder="Include the job responsibilities, required qualifications, and skills..."
                            className="w-full resize-y rounded-lg border border-[#dcebe3] bg-white p-2.5 text-[11px] leading-5 text-[#31584d] outline-none focus:border-[#65a991] focus:ring-2 focus:ring-[#e1f1e8]"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[9px] leading-4 text-[#82918c]">
                              Minimum 50 characters. Your resume is matched locally with Ollama.
                            </p>
                            <button
                              type="submit"
                              disabled={scanningId !== null || atsJobDescription.trim().length < 50}
                              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#0d7771] px-3 text-[10px] font-semibold text-white hover:bg-[#096862] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {scanningId === resume.id ? (
                                <LoaderCircle size={13} className="animate-spin" />
                              ) : (
                                <ScanSearch size={13} />
                              )}
                              {scanningId === resume.id ? "Scanning…" : "Scan Resume"}
                            </button>
                          </div>
                        </form>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
          {!loading && serverTotal > PAGE_SIZE && (
            <nav aria-label="Resume history pages" className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void refreshResumes(page - 1).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load resume history."))}
                className="rounded-lg border border-[#dcebe3] px-3 py-2 text-xs font-semibold text-[#55746b] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-[#71847b]">Page {page} of {Math.ceil(serverTotal / PAGE_SIZE)}</span>
              <button
                type="button"
                disabled={page >= Math.ceil(serverTotal / PAGE_SIZE)}
                onClick={() => void refreshResumes(page + 1).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load resume history."))}
                className="rounded-lg border border-[#dcebe3] px-3 py-2 text-xs font-semibold text-[#55746b] disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </section>
        {analysisView && (
          <ResumeAnalysisResults
            analysis={analysisView.analysis}
            title={analysisView.title}
          />
        )}
        {atsView && (
          <ATSScanResults report={atsView.report} title={atsView.title} />
        )}
      </div>

      {preview && <ResumePreview resume={preview} onClose={() => setPreview(null)} />}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082f32]/60 p-4" role="alertdialog" aria-modal="true" aria-labelledby="delete-resume-title" aria-describedby="delete-resume-description">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#fff0ee] text-[#bd5b51]"><Trash2 size={18} /></span>
            <h2 id="delete-resume-title" className="mt-4 text-base font-semibold text-[#214647]">Delete this resume?</h2>
            <p id="delete-resume-description" className="mt-2 text-sm leading-6 text-[#788981]">
              <span className="font-medium text-[#4c6259]">{deleteTarget.name}</span> will be permanently removed from your resume history.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)} className="h-9 rounded-xl border border-[#e5ede8] px-4 text-xs font-semibold text-[#5f746a] hover:bg-[#f6faf7] disabled:opacity-60">
                Cancel
              </button>
              <button type="button" disabled={deleting} onClick={() => void confirmDelete()} className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#b84f47] px-4 text-xs font-semibold text-white hover:bg-[#9d3e37] disabled:opacity-60">
                {deleting && <LoaderCircle size={14} className="animate-spin" />}
                Delete resume
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspacePageShell>
  );
}
