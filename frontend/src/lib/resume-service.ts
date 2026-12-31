import { apiError, apiFetch, apiUrl } from "@/lib/api-client";

export type ResumeDetails = {
  candidate_name: string | null;
  email: string | null;
  phone: string | null;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  extracted_text?: string;
};

export type AcademicMarks = {
  type: "percentage" | "cgpa" | "Not Available";
  value: number | null;
  scale: number | null;
};

export type JobRecommendation = {
  role: string;
  why_recommended: string;
  department_relevance: string;
  matching_skills: string[];
  additional_skills_required: string[];
  academic_eligibility: string;
  suitable_year: string;
  match_percentage: number | null;
};

export type ResumeAnalysis = {
  profile: {
    department: string;
    skills: string[];
    academic_marks: AcademicMarks;
    academic_year: string;
  };
  summary: string;
  recommendations: JobRecommendation[];
  model: string;
  analyzed_at: string;
  available_factors: string[];
};

export type ATSRequirement = {
  requirement: string;
  importance: "required" | "preferred";
  evidence: string | null;
};

export type ATSScanReport = {
  role_title: string;
  overall_score: number;
  qualification_score: number | null;
  skill_score: number | null;
  keyword_score: number | null;
  qualifications: ATSRequirement[];
  skills: ATSRequirement[];
  keywords: ATSRequirement[];
  model: string;
  scanned_at: string;
};

export type ResumeContentScore = {
  resume_score: number;
  score_breakdown: Array<{
    category: string;
    score: number;
    weight: number;
  }>;
  feedback: string[];
  scoring_note: string;
};

export type StoredResume = {
  id: string;
  name: string;
  format: "PDF" | "DOCX";
  size: number;
  uploadedAt: string;
  blob?: Blob;
  source: "backend" | "browser";
  ownerId?: string;
  candidateName?: string | null;
  processingStatus?: string;
  details?: ResumeDetails;
  analysis?: ResumeAnalysis | null;
  contentScore?: ResumeContentScore | null;
  atsScan?: ATSScanReport | null;
  atsScannedAt?: string | null;
};

export type ResumePage = {
  items: StoredResume[];
  total: number;
  serverTotal: number;
  page: number;
  pageSize: number;
};

type ApiResume = {
  id: string;
  original_filename: string;
  candidate_name: string | null;
  email: string | null;
  phone: string | null;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  uploaded_at: string;
  processing_status: string;
  size_bytes: number;
  extracted_text?: string;
  analysis?: ResumeAnalysis | null;
  content_score?: ResumeContentScore | null;
  ats_scan?: ATSScanReport | null;
  ats_scanned_at?: string | null;
};

type ApiResumePage = {
  items: ApiResume[];
  total: number;
  page: number;
  page_size: number;
};

const DATABASE_NAME = "nextstep-resumes";
const DATABASE_VERSION = 1;
const STORE_NAME = "resumes";

function openResumeDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser does not support local resume storage."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open resume storage."));
    request.onblocked = () =>
      reject(new Error("Resume storage is blocked by another open tab."));
  });
}

function closeOnComplete(transaction: IDBTransaction, database: IDBDatabase) {
  transaction.addEventListener("complete", () => database.close(), { once: true });
  transaction.addEventListener("abort", () => database.close(), { once: true });
  transaction.addEventListener("error", () => database.close(), { once: true });
}

function listBrowserResumes(ownerId: string): Promise<StoredResume[]> {
  return openResumeDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readonly");
        closeOnComplete(transaction, database);
        const request = transaction.objectStore(STORE_NAME).getAll();
        request.onsuccess = () =>
          resolve(
            (request.result as StoredResume[])
              .filter((resume) => resume.ownerId === ownerId)
              .map((resume) => ({ ...resume, source: "browser" as const }))
              .sort(
                (left, right) =>
                  new Date(right.uploadedAt).getTime() -
                  new Date(left.uploadedAt).getTime(),
              ),
          );
        request.onerror = () =>
          reject(request.error ?? new Error("Could not load browser-saved resumes."));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error("Could not load browser-saved resumes."));
      }),
  );
}

function fromApiResume(resume: ApiResume): StoredResume {
  const extension = resume.original_filename.toLowerCase().split(".").pop();
  return {
    id: resume.id,
    name: resume.original_filename,
    format: extension === "docx" ? "DOCX" : "PDF",
    size: resume.size_bytes,
    uploadedAt: resume.uploaded_at,
    source: "backend",
    candidateName: resume.candidate_name,
    processingStatus: resume.processing_status,
    analysis: resume.analysis,
    contentScore: resume.content_score,
    atsScan: resume.ats_scan,
    atsScannedAt: resume.ats_scanned_at,
    details: {
      candidate_name: resume.candidate_name,
      email: resume.email,
      phone: resume.phone,
      skills: resume.skills,
      education: resume.education,
      experience: resume.experience,
      projects: resume.projects,
      certifications: resume.certifications,
      extracted_text: resume.extracted_text,
    },
  };
}

export async function listResumes(
  ownerId: string,
  page = 1,
  pageSize = 12,
): Promise<ResumePage> {
  const [response, browserResumes] = await Promise.all([
    apiFetch(`/api/resumes?page=${page}&page_size=${pageSize}`, {
      cache: "no-store",
    }),
    listBrowserResumes(ownerId),
  ]);
  if (!response.ok) throw await apiError(response, "resume service");
  const result = (await response.json()) as ApiResumePage;
  return {
    items: [
      ...result.items.map(fromApiResume),
      ...(page === 1 ? browserResumes : []),
    ].sort(
      (left, right) =>
        new Date(right.uploadedAt).getTime() - new Date(left.uploadedAt).getTime(),
    ),
    total: result.total + browserResumes.length,
    serverTotal: result.total,
    page: result.page,
    pageSize: result.page_size,
  };
}

export async function uploadResume(file: File): Promise<StoredResume> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiFetch("/api/resumes/upload", {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw await apiError(response, "resume service");
  return fromApiResume((await response.json()) as ApiResume);
}

export async function getResumeDetails(id: string): Promise<StoredResume> {
  const response = await apiFetch(`/api/resumes/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (!response.ok) throw await apiError(response, "resume service");
  return fromApiResume((await response.json()) as ApiResume);
}

export async function getResumeBlob(id: string): Promise<Blob> {
  const response = await apiFetch(
    `/api/resumes/${encodeURIComponent(id)}/view`,
    { cache: "no-store" },
  );
  if (!response.ok) throw await apiError(response, "resume service");
  return response.blob();
}

export async function analyzeResume(id: string): Promise<ResumeAnalysis> {
  const response = await apiFetch(
    `/api/resumes/${encodeURIComponent(id)}/analyze`,
    { method: "POST" },
  );
  if (!response.ok) throw await apiError(response, "resume service");
  const result = (await response.json()) as { analysis: ResumeAnalysis };
  return result.analysis;
}

export async function scanResumeForATS(
  id: string,
  jobDescription: string,
): Promise<ATSScanReport> {
  const response = await apiFetch(
    `/api/resumes/${encodeURIComponent(id)}/ats-scan`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_description: jobDescription }),
    },
  );
  if (!response.ok) throw await apiError(response, "resume service");
  const result = (await response.json()) as { ats_scan: ATSScanReport };
  return result.ats_scan;
}

export function getResumeFileUrl(id: string, download = false) {
  const query = download ? "?download=true" : "";
  return apiUrl(`/api/resumes/${encodeURIComponent(id)}/view${query}`);
}

export async function saveResumes(
  resumes: StoredResume[],
  ownerId: string,
): Promise<void> {
  if (resumes.length === 0) return;
  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    closeOnComplete(transaction, database);
    const store = transaction.objectStore(STORE_NAME);
    for (const resume of resumes) {
      store.add({ ...resume, ownerId, source: "browser" });
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not save uploaded resumes."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not save uploaded resumes."));
  });
}

export async function deleteResume(
  id: string,
  source: StoredResume["source"],
  ownerId: string,
): Promise<void> {
  if (source === "backend") {
    const response = await apiFetch(`/api/resumes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!response.ok) throw await apiError(response, "resume service");
    return;
  }

  const database = await openResumeDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    closeOnComplete(transaction, database);
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => {
      const resume = request.result as StoredResume | undefined;
      if (resume?.ownerId === ownerId) store.delete(id);
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not delete the resume."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not delete the resume."));
  });
}
