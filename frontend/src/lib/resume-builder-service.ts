import { apiError, apiFetch } from "@/lib/api-client";

export type BuilderTemplate = "classic" | "modern" | "executive";

export type PersonalDetails = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
};

export type EducationEntry = {
  id: string;
  institution: string;
  degree: string;
  specialization: string;
  graduationYear: string;
  grade: string;
  details: string;
};

export type ExperienceEntry = {
  id: string;
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type ProjectEntry = {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  link: string;
};

export type CertificationEntry = {
  id: string;
  name: string;
  organization: string;
  issueDate: string;
  credentialUrl: string;
};

export type BuilderResumeData = {
  personalDetails: PersonalDetails;
  careerObjective: string;
  education: EducationEntry[];
  skills: string[];
  projects: ProjectEntry[];
  internships: ExperienceEntry[];
  certifications: CertificationEntry[];
  achievements: string[];
  languages: string[];
  workExperience: ExperienceEntry[];
};

export type GeneratedEntry = {
  id: string;
  bulletPoints: string[];
};

export type GeneratedResumeContent = {
  careerObjective: string;
  workExperience: GeneratedEntry[];
  internships: GeneratedEntry[];
  projects: GeneratedEntry[];
};

export type BuilderDocument = {
  id: string;
  title: string;
  template: BuilderTemplate;
  data: BuilderResumeData;
  generatedContent: GeneratedResumeContent | null;
  createdAt: string;
  updatedAt: string;
};

export type BuilderDraftSummary = {
  id: string;
  title: string;
  template: BuilderTemplate;
  hasGeneratedContent: boolean;
  updatedAt: string;
};

export const emptyBuilderResume: BuilderResumeData = {
  personalDetails: {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
  },
  careerObjective: "",
  education: [],
  skills: [],
  projects: [],
  internships: [],
  certifications: [],
  achievements: [],
  languages: [],
  workExperience: [],
};

async function readDocument(response: Response): Promise<BuilderDocument> {
  if (!response.ok) throw await apiError(response, "builder service");
  return (await response.json()) as BuilderDocument;
}

export async function listBuilderDrafts(): Promise<BuilderDraftSummary[]> {
  const response = await apiFetch("/api/builder/resumes", { cache: "no-store" });
  if (!response.ok) throw await apiError(response, "builder service");
  const result = (await response.json()) as { items: BuilderDraftSummary[] };
  return result.items;
}

export async function getBuilderDraft(id: string): Promise<BuilderDocument> {
  return readDocument(
    await apiFetch(`/api/builder/resumes/${encodeURIComponent(id)}`, {
      cache: "no-store",
    }),
  );
}

export async function saveBuilderDraft(
  draft: Pick<BuilderDocument, "title" | "template" | "data">,
  id?: string,
): Promise<BuilderDocument> {
  const response = await apiFetch(
    id ? `/api/builder/resumes/${encodeURIComponent(id)}` : "/api/builder/resumes",
    {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    },
  );
  return readDocument(response);
}

export async function generateBuilderResume(id: string): Promise<BuilderDocument> {
  return readDocument(
    await apiFetch(`/api/builder/resumes/${encodeURIComponent(id)}/generate`, {
      method: "POST",
    }),
  );
}
