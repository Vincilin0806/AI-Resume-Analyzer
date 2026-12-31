"use client";

import {
  AlertCircle,
  FilePlus2,
  FileText,
  GraduationCap,
  Languages,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserRound,
  BriefcaseBusiness,
  FolderKanban,
  Award,
  WandSparkles,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import WorkspacePageShell from "@/components/workspace-page-shell";
import ResumePDFPreview from "@/components/resume-pdf-preview";
import {
  generateBuilderResume,
  getBuilderDraft,
  listBuilderDrafts,
  saveBuilderDraft,
  emptyBuilderResume,
  type BuilderDraftSummary,
  type BuilderResumeData,
  type BuilderTemplate,
  type CertificationEntry,
  type EducationEntry,
  type ExperienceEntry,
  type ProjectEntry,
} from "@/lib/resume-builder-service";
import { loadProfile } from "@/lib/profile-service";

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  multiline?: boolean;
  required?: boolean;
};

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  multiline = false,
  required = false,
}: FieldProps) {
  const controlClass =
    "w-full rounded-xl border border-[#e3ece6] bg-white px-3 py-2.5 text-xs text-[#31514a] outline-none transition focus:border-[#65ad91] focus:ring-2 focus:ring-[#d9efe2] placeholder:text-[#a2aea8]";

  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">
        {label}
        {required && <span className="ml-1 text-[#bd6b5b]">*</span>}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={4}
          required={required}
          className={`${controlClass} min-h-24 resize-y leading-5`}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          className={`${controlClass} h-10`}
        />
      )}
    </label>
  );
}

function SectionCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof UserRound;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#e7efea] bg-white p-4 shadow-[0_2px_8px_rgba(30,75,60,0.025)] sm:p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e6f4ed] text-[#27816a]">
          <Icon size={17} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-[#214647]">{title}</h2>
          {description && (
            <p className="mt-0.5 text-[11px] text-[#8a9992]">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

function EntryList<T extends { id: string }>({
  title,
  items,
  onAdd,
  onUpdate,
  onRemove,
  renderItem,
}: {
  title: string;
  items: T[];
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<T>) => void;
  onRemove: (id: string) => void;
  renderItem: (
    item: T,
    update: (patch: Partial<T>) => void,
  ) => ReactNode;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <article
          key={item.id}
          className="rounded-xl border border-[#edf1ee] bg-[#fbfdfc] p-3"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-semibold text-[#55746b]">
              {title} {index + 1}
            </p>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="flex size-8 items-center justify-center rounded-lg text-[#b66b61] hover:bg-[#fff3f1]"
              aria-label={`Remove ${title.toLowerCase()} ${index + 1}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
          {renderItem(item, (patch) => onUpdate(item.id, patch))}
        </article>
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-[#b9d8c8] px-3 text-[11px] font-semibold text-[#347862] hover:bg-[#f4faf6]"
      >
        <Plus size={14} /> Add {title.toLowerCase()}
      </button>
    </div>
  );
}

function splitList(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function makeId() {
  return crypto.randomUUID();
}

function replaceEntry<T extends { id: string }>(
  entries: T[],
  id: string,
  patch: Partial<T>,
) {
  return entries.map((entry) =>
    entry.id === id ? { ...entry, ...patch } : entry,
  );
}

export default function ResumeBuilderPage() {
  const [drafts, setDrafts] = useState<BuilderDraftSummary[]>([]);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [title, setTitle] = useState("My Resume");
  const [template, setTemplate] = useState<BuilderTemplate>("classic");
  const [data, setData] = useState<BuilderResumeData>(emptyBuilderResume);
  const [generatedContent, setGeneratedContent] =
    useState<Awaited<ReturnType<typeof getBuilderDraft>>["generatedContent"]>(
      null,
    );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshDrafts = useCallback(async () => {
    setDrafts(await listBuilderDrafts());
  }, []);

  useEffect(() => {
    let active = true;
    listBuilderDrafts()
      .then((savedDrafts) => {
        if (active) setDrafts(savedDrafts);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load saved builder resumes.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const changeData = <K extends keyof BuilderResumeData>(
    key: K,
    value: BuilderResumeData[K],
  ) => {
    setData((current) => ({ ...current, [key]: value }));
    setGeneratedContent(null);
    setDirty(true);
    setNotice("");
  };

  const loadDraft = async (id: string) => {
    if (!id) return;
    if (dirty && !window.confirm("Discard unsaved changes and open this draft?")) {
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const document = await getBuilderDraft(id);
      setDocumentId(document.id);
      setTitle(document.title);
      setTemplate(document.template);
      setData(document.data);
      setGeneratedContent(document.generatedContent);
      setDirty(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open this draft.");
    } finally {
      setLoading(false);
    }
  };

  const createNewDraft = () => {
    if (dirty && !window.confirm("Discard unsaved changes and start a new resume?")) {
      return;
    }
    setDocumentId(null);
    setTitle("My Resume");
    setTemplate("classic");
    setData(emptyBuilderResume);
    setGeneratedContent(null);
    setDirty(false);
    setError("");
    setNotice("");
  };

  const saveDraft = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const document = await saveBuilderDraft(
        { title: title.trim() || "My Resume", template, data },
        documentId ?? undefined,
      );
      setDocumentId(document.id);
      setTitle(document.title);
      setGeneratedContent(document.generatedContent);
      setDirty(false);
      await refreshDrafts();
      setNotice("Draft saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this draft.");
    } finally {
      setSaving(false);
    }
  };

  const generateResume = async () => {
    setGenerating(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveBuilderDraft(
        { title: title.trim() || "My Resume", template, data },
        documentId ?? undefined,
      );
      setDocumentId(saved.id);
      setTitle(saved.title);
      const generated = await generateBuilderResume(saved.id);
      setGeneratedContent(generated.generatedContent);
      setDirty(false);
      await refreshDrafts();
      setNotice("Resume content generated and saved. Review it before downloading.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not generate resume content.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const prefillFromProfile = async () => {
    if (dirty && !window.confirm("Replace the current form with profile details?")) {
      return;
    }
    setError("");
    setNotice("");
    try {
      const profile = await loadProfile();
      const entries = profile.experience.map((item) => ({
        id: makeId(),
        companyName: item.companyName,
        jobTitle: item.jobTitle,
        startDate: item.startDate,
        endDate: item.endDate,
        description: item.description,
      }));
      const profileData: BuilderResumeData = {
        ...emptyBuilderResume,
        personalDetails: {
          fullName: profile.personal.fullName,
          email: profile.personal.email,
          phone: profile.personal.phone,
          location: profile.personal.location,
          linkedinUrl: profile.personal.linkedinUrl,
          githubUrl: profile.personal.githubUrl,
          portfolioUrl: profile.personal.portfolioUrl,
        },
        careerObjective: profile.summary,
        education:
          profile.education.college ||
          profile.education.degree ||
          profile.education.specialization
            ? [
                {
                  id: makeId(),
                  institution: profile.education.college,
                  degree: profile.education.degree,
                  specialization: profile.education.specialization,
                  graduationYear: profile.education.graduationYear,
                  grade: profile.education.grade,
                  details: "",
                },
              ]
            : [],
        skills: [
          ...profile.skills.technical,
          ...profile.skills.programming,
          ...profile.skills.tools,
          ...profile.skills.soft,
        ].filter((skill, index, list) => list.indexOf(skill) === index),
        projects: profile.projects.map((project) => ({
          id: makeId(),
          title: project.title,
          description: project.description,
          technologies: project.technologies,
          link: project.demoUrl || project.githubUrl,
        })),
        internships: entries
          .filter((entry) => entry.jobTitle.toLowerCase().includes("intern"))
          .map((entry) => ({ ...entry })),
        certifications: profile.certifications.map((certification) => ({
          id: makeId(),
          name: certification.name,
          organization: certification.organization,
          issueDate: certification.issueDate,
          credentialUrl: certification.credentialUrl,
        })),
        languages: profile.languages,
        workExperience: entries.filter(
          (entry) => !entry.jobTitle.toLowerCase().includes("intern"),
        ),
      };
      setData(profileData);
      setGeneratedContent(null);
      setDirty(true);
      setNotice("Profile details added. Review and complete the resume sections.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not prefill details from your profile.",
      );
    }
  };

  const removeEntry = (
    key: "education" | "projects" | "internships" | "certifications" | "workExperience",
    id: string,
  ) => {
    if (key === "education") {
      changeData("education", data.education.filter((entry) => entry.id !== id));
    } else if (key === "projects") {
      changeData("projects", data.projects.filter((entry) => entry.id !== id));
    } else if (key === "internships") {
      changeData("internships", data.internships.filter((entry) => entry.id !== id));
    } else if (key === "certifications") {
      changeData(
        "certifications",
        data.certifications.filter((entry) => entry.id !== id),
      );
    } else {
      changeData(
        "workExperience",
        data.workExperience.filter((entry) => entry.id !== id),
      );
    }
  };

  const hasGenerationInput =
    data.careerObjective.trim().length > 0 ||
    [...data.workExperience, ...data.internships, ...data.projects].some(
      (entry) => entry.description.trim().length > 0,
    );

  return (
    <WorkspacePageShell active="builder">
      <div className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-col gap-4 rounded-2xl border border-[#dcebe3] bg-white p-4 shadow-[0_2px_8px_rgba(30,75,60,0.025)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
              Resume Builder
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#214647]">
              Build a clear, ATS-friendly resume
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#82918c]">
              Add your own details, polish the wording with local Ollama, then review and download the PDF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void prefillFromProfile()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dcebe3] px-3 text-[11px] font-semibold text-[#347862] hover:bg-[#f4faf6]"
            >
              <UserRound size={14} /> Prefill from profile
            </button>
            <button
              type="button"
              onClick={createNewDraft}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0d7771] px-3 text-[11px] font-semibold text-white hover:bg-[#096862]"
            >
              <FilePlus2 size={14} /> New resume
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f1d8d5] bg-[#fff5f3] p-3 text-xs text-[#a9483f]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-xl border border-[#d5eadc] bg-[#f0f8f2] p-3 text-xs text-[#347862]"
          >
            {notice}
          </p>
        )}

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(440px,0.92fr)]">
          <div className="space-y-4">
            <SectionCard
              icon={FileText}
              title="Draft and template"
              description="Save multiple resumes and switch their visual style."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Resume name"
                  value={title}
                  onChange={(value) => {
                    setTitle(value);
                    setDirty(true);
                  }}
                  placeholder="e.g. Software Engineer Resume"
                  required
                />
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">
                    Open saved draft
                  </span>
                  <select
                    value={documentId ?? ""}
                    onChange={(event) => void loadDraft(event.target.value)}
                    disabled={loading || drafts.length === 0}
                    className="h-10 w-full rounded-xl border border-[#e3ece6] bg-white px-3 text-xs text-[#31514a] outline-none focus:border-[#65ad91] disabled:bg-[#f7faf8]"
                  >
                    <option value="">
                      {loading ? "Loading drafts…" : "Current new draft"}
                    </option>
                    {drafts.map((draft) => (
                      <option key={draft.id} value={draft.id}>
                        {draft.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["classic", "Classic", "Traditional serif headings"],
                    ["modern", "Modern", "Clean contemporary teal"],
                    ["executive", "Executive", "Refined neutral accent"],
                  ] as const
                ).map(([value, label, description]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={template === value}
                    onClick={() => {
                      setTemplate(value);
                      setDirty(true);
                    }}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      template === value
                        ? "border-[#57a38a] bg-[#f0f8f2]"
                        : "border-[#edf1ee] hover:bg-[#fbfdfc]"
                    }`}
                  >
                    <span className="block text-xs font-semibold text-[#31584d]">
                      {label}
                    </span>
                    <span className="mt-1 block text-[9px] text-[#82918c]">
                      {description}
                    </span>
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              icon={UserRound}
              title="Personal details"
              description="Only the details you enter here appear in your resume."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Full name"
                  value={data.personalDetails.fullName}
                  onChange={(fullName) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      fullName,
                    })
                  }
                  placeholder="Your name"
                  required
                />
                <Field
                  label="Email"
                  type="email"
                  value={data.personalDetails.email}
                  onChange={(email) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      email,
                    })
                  }
                  placeholder="name@example.com"
                />
                <Field
                  label="Phone"
                  type="tel"
                  value={data.personalDetails.phone}
                  onChange={(phone) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      phone,
                    })
                  }
                  placeholder="+1 555 123 4567"
                />
                <Field
                  label="Location"
                  value={data.personalDetails.location}
                  onChange={(location) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      location,
                    })
                  }
                  placeholder="City, Country"
                />
                <Field
                  label="LinkedIn URL"
                  value={data.personalDetails.linkedinUrl}
                  onChange={(linkedinUrl) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      linkedinUrl,
                    })
                  }
                  placeholder="linkedin.com/in/yourname"
                />
                <Field
                  label="GitHub URL"
                  value={data.personalDetails.githubUrl}
                  onChange={(githubUrl) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      githubUrl,
                    })
                  }
                  placeholder="github.com/yourname"
                />
                <Field
                  label="Portfolio URL"
                  value={data.personalDetails.portfolioUrl}
                  onChange={(portfolioUrl) =>
                    changeData("personalDetails", {
                      ...data.personalDetails,
                      portfolioUrl,
                    })
                  }
                  placeholder="yourportfolio.com"
                />
              </div>
            </SectionCard>

            <SectionCard
              icon={Sparkles}
              title="Career objective"
              description="Optional. Ollama can improve grammar without adding unsupported facts."
            >
              <Field
                label="Objective"
                value={data.careerObjective}
                onChange={(value) => changeData("careerObjective", value)}
                placeholder="Describe the role you are seeking and the strengths you want to contribute."
                multiline
              />
            </SectionCard>

            <SectionCard icon={GraduationCap} title="Education">
              <EntryList<EducationEntry>
                title="Education"
                items={data.education}
                onAdd={() =>
                  changeData("education", [
                    ...data.education,
                    {
                      id: makeId(),
                      institution: "",
                      degree: "",
                      specialization: "",
                      graduationYear: "",
                      grade: "",
                      details: "",
                    },
                  ])
                }
                onUpdate={(id, patch) =>
                  changeData(
                    "education",
                    replaceEntry(data.education, id, patch),
                  )
                }
                onRemove={(id) => removeEntry("education", id)}
                renderItem={(entry, update) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Institution"
                      value={entry.institution}
                      onChange={(institution) => update({ institution })}
                    />
                    <Field
                      label="Degree or qualification"
                      value={entry.degree}
                      onChange={(degree) => update({ degree })}
                    />
                    <Field
                      label="Specialization"
                      value={entry.specialization}
                      onChange={(specialization) => update({ specialization })}
                    />
                    <Field
                      label="Graduation year"
                      value={entry.graduationYear}
                      onChange={(graduationYear) => update({ graduationYear })}
                    />
                    <Field
                      label="Grade or GPA"
                      value={entry.grade}
                      onChange={(grade) => update({ grade })}
                    />
                    <Field
                      label="Relevant coursework or details"
                      value={entry.details}
                      onChange={(details) => update({ details })}
                      multiline
                    />
                  </div>
                )}
              />
            </SectionCard>

            <SectionCard
              icon={WandSparkles}
              title="Skills"
              description="Enter only skills you can support with your own experience."
            >
              <Field
                label="Skills"
                value={data.skills.join("\n")}
                onChange={(value) => changeData("skills", splitList(value))}
                placeholder={"Python\nData analysis\nCommunication"}
                multiline
              />
            </SectionCard>

            <SectionCard
              icon={BriefcaseBusiness}
              title="Work experience"
              description="Include roles and responsibilities you personally provided."
            >
              <EntryList<ExperienceEntry>
                title="Work experience"
                items={data.workExperience}
                onAdd={() =>
                  changeData("workExperience", [
                    ...data.workExperience,
                    {
                      id: makeId(),
                      companyName: "",
                      jobTitle: "",
                      startDate: "",
                      endDate: "",
                      description: "",
                    },
                  ])
                }
                onUpdate={(id, patch) =>
                  changeData(
                    "workExperience",
                    replaceEntry(data.workExperience, id, patch),
                  )
                }
                onRemove={(id) => removeEntry("workExperience", id)}
                renderItem={(entry, update) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Job title"
                      value={entry.jobTitle}
                      onChange={(jobTitle) => update({ jobTitle })}
                    />
                    <Field
                      label="Company"
                      value={entry.companyName}
                      onChange={(companyName) => update({ companyName })}
                    />
                    <Field
                      label="Start date"
                      value={entry.startDate}
                      onChange={(startDate) => update({ startDate })}
                      placeholder="Month YYYY"
                    />
                    <Field
                      label="End date"
                      value={entry.endDate}
                      onChange={(endDate) => update({ endDate })}
                      placeholder="Month YYYY or Present"
                    />
                    <div className="sm:col-span-2">
                      <Field
                        label="Responsibilities and outcomes"
                        value={entry.description}
                        onChange={(description) => update({ description })}
                        placeholder="Write what you did. Do not add results unless you can support them."
                        multiline
                      />
                    </div>
                  </div>
                )}
              />
            </SectionCard>

            <SectionCard
              icon={BriefcaseBusiness}
              title="Internships"
              description="Add internships separately from full-time work."
            >
              <EntryList<ExperienceEntry>
                title="Internship"
                items={data.internships}
                onAdd={() =>
                  changeData("internships", [
                    ...data.internships,
                    {
                      id: makeId(),
                      companyName: "",
                      jobTitle: "",
                      startDate: "",
                      endDate: "",
                      description: "",
                    },
                  ])
                }
                onUpdate={(id, patch) =>
                  changeData(
                    "internships",
                    replaceEntry(data.internships, id, patch),
                  )
                }
                onRemove={(id) => removeEntry("internships", id)}
                renderItem={(entry, update) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Internship title"
                      value={entry.jobTitle}
                      onChange={(jobTitle) => update({ jobTitle })}
                    />
                    <Field
                      label="Organization"
                      value={entry.companyName}
                      onChange={(companyName) => update({ companyName })}
                    />
                    <Field
                      label="Start date"
                      value={entry.startDate}
                      onChange={(startDate) => update({ startDate })}
                    />
                    <Field
                      label="End date"
                      value={entry.endDate}
                      onChange={(endDate) => update({ endDate })}
                    />
                    <div className="sm:col-span-2">
                      <Field
                        label="Responsibilities and outcomes"
                        value={entry.description}
                        onChange={(description) => update({ description })}
                        multiline
                      />
                    </div>
                  </div>
                )}
              />
            </SectionCard>

            <SectionCard
              icon={FolderKanban}
              title="Projects"
              description="Describe your contribution and list only the technologies you used."
            >
              <EntryList<ProjectEntry>
                title="Project"
                items={data.projects}
                onAdd={() =>
                  changeData("projects", [
                    ...data.projects,
                    {
                      id: makeId(),
                      title: "",
                      description: "",
                      technologies: [],
                      link: "",
                    },
                  ])
                }
                onUpdate={(id, patch) =>
                  changeData(
                    "projects",
                    replaceEntry(data.projects, id, patch),
                  )
                }
                onRemove={(id) => removeEntry("projects", id)}
                renderItem={(entry, update) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Project name"
                      value={entry.title}
                      onChange={(title) => update({ title })}
                    />
                    <Field
                      label="Technologies (comma separated)"
                      value={entry.technologies.join(", ")}
                      onChange={(value) => update({ technologies: splitList(value) })}
                    />
                    <div className="sm:col-span-2">
                      <Field
                        label="Description"
                        value={entry.description}
                        onChange={(description) => update({ description })}
                        multiline
                      />
                    </div>
                    <Field
                      label="Project URL"
                      value={entry.link}
                      onChange={(link) => update({ link })}
                    />
                  </div>
                )}
              />
            </SectionCard>

            <SectionCard icon={Award} title="Certifications">
              <EntryList<CertificationEntry>
                title="Certification"
                items={data.certifications}
                onAdd={() =>
                  changeData("certifications", [
                    ...data.certifications,
                    {
                      id: makeId(),
                      name: "",
                      organization: "",
                      issueDate: "",
                      credentialUrl: "",
                    },
                  ])
                }
                onUpdate={(id, patch) =>
                  changeData(
                    "certifications",
                    replaceEntry(data.certifications, id, patch),
                  )
                }
                onRemove={(id) => removeEntry("certifications", id)}
                renderItem={(entry, update) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="Certification name"
                      value={entry.name}
                      onChange={(name) => update({ name })}
                    />
                    <Field
                      label="Issuing organization"
                      value={entry.organization}
                      onChange={(organization) => update({ organization })}
                    />
                    <Field
                      label="Issue date"
                      value={entry.issueDate}
                      onChange={(issueDate) => update({ issueDate })}
                    />
                    <Field
                      label="Credential URL"
                      value={entry.credentialUrl}
                      onChange={(credentialUrl) => update({ credentialUrl })}
                    />
                  </div>
                )}
              />
            </SectionCard>

            <SectionCard
              icon={Sparkles}
              title="Achievements"
              description="Add awards or outcomes that you can substantiate."
            >
              <Field
                label="One achievement per line"
                value={data.achievements.join("\n")}
                onChange={(value) => changeData("achievements", splitList(value))}
                placeholder={"Award or achievement\nRecognition"}
                multiline
              />
            </SectionCard>

            <SectionCard icon={Languages} title="Languages">
              <Field
                label="One language per line"
                value={data.languages.join("\n")}
                onChange={(value) => changeData("languages", splitList(value))}
                placeholder={"English\nTamil"}
                multiline
              />
            </SectionCard>

            <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dcebe3] bg-white/95 p-3 shadow-lg backdrop-blur">
              <span className="text-[10px] text-[#82918c]">
                {dirty ? "Unsaved changes" : "Changes saved"}
                {generatedContent && !dirty ? " · Content generated" : ""}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void saveDraft()}
                  disabled={saving || generating}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dcebe3] px-3 text-[11px] font-semibold text-[#347862] hover:bg-[#f4faf6] disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={() => void generateResume()}
                  disabled={saving || generating || !hasGenerationInput}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0d7771] px-3 text-[11px] font-semibold text-white hover:bg-[#096862] disabled:opacity-60"
                >
                  {generating ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {generating
                    ? "Generating…"
                    : generatedContent
                      ? "Regenerate content"
                      : "Generate resume"}
                </button>
              </div>
            </div>
          </div>

          <aside className="space-y-4 xl:sticky xl:top-4">
            <ResumePDFPreview
              data={data}
              generatedContent={generatedContent}
              template={template}
              title={title}
            />
            <div className="rounded-xl border border-[#f1e7c9] bg-[#fffaf0] p-3 text-[10px] leading-4 text-[#806b3c]">
              AI-polished content uses the details you entered. Review names,
              dates, and statements before downloading; the original draft stays
              editable.
            </div>
          </aside>
        </div>
      </div>
    </WorkspacePageShell>
  );
}
