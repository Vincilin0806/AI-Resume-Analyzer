"use client";

import {
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  CircleUserRound,
  GraduationCap,
  Link as LinkIcon,
  LockKeyhole,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  Upload,
  UserRound,
  X,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import WorkspacePageShell from "@/components/workspace-page-shell";
import { UserAvatar } from "@/components/account-controls";
import { useAuth } from "@/lib/auth-context";
import { updateCurrentUserPassword, uploadCurrentUserPicture } from "@/lib/auth-service";
import {
  emptyProfile,
  loadProfile,
  saveProfile,
  type CareerStatus,
  type ProfileCertification,
  type ProfileExperience,
  type ProfileProject,
  type UserProfile,
} from "@/lib/profile-service";

type FieldProps = {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  multiline?: boolean;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
  autoComplete?: string;
};

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  multiline = false,
  required = false,
  disabled = false,
  minLength,
  autoComplete,
}: FieldProps) {
  const controlClass = `w-full rounded-xl border border-[#e3ece6] bg-white px-3 py-2.5 text-sm text-[#31514a] outline-none transition focus:border-[#65ad91] focus:ring-2 focus:ring-[#d9efe2] disabled:bg-[#f7faf8] disabled:text-[#587067] ${
    disabled ? "cursor-default" : ""
  }`;

  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">
        {label}
        {required && !disabled && <span className="ml-1 text-[#bd6b5b]">*</span>}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          rows={4}
          disabled={disabled}
          className={`${controlClass} min-h-24 resize-y leading-6 placeholder:text-[#a2aea8]`}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          required={required && !disabled}
          minLength={minLength}
          autoComplete={autoComplete}
          disabled={disabled}
          className={`${controlClass} h-10 placeholder:text-[#a2aea8]`}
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
          {description && <p className="mt-0.5 text-[11px] text-[#8a9992]">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function DisplayValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-medium text-[#89978f]">{label}</p>
      {value ? (
        <p className="mt-1 break-words text-sm font-medium text-[#3d5a50]">{value}</p>
      ) : (
        <p className="mt-1 text-sm text-[#b0bbb5]">Not added yet</p>
      )}
    </div>
  );
}

function TagEditor({
  label,
  values,
  onChange,
  editing,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  editing: boolean;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");

  const addTag = () => {
    const tag = draft.trim();
    if (!tag || values.some((value) => value.toLocaleLowerCase() === tag.toLocaleLowerCase())) return;
    onChange([...values, tag]);
    setDraft("");
  };

  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold text-[#60766d]">{label}</p>
      {editing && (
        <div className="mb-2 flex gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTag();
              }
            }}
            placeholder={placeholder}
            aria-label={`Add ${label.toLowerCase()}`}
            className="h-9 min-w-0 flex-1 rounded-lg border border-[#e3ece6] px-3 text-xs text-[#31514a] outline-none focus:border-[#65ad91] focus:ring-2 focus:ring-[#d9efe2]"
          />
          <button type="button" onClick={addTag} className="flex h-9 items-center gap-1 rounded-lg bg-[#edf7f1] px-3 text-xs font-semibold text-[#247b67] hover:bg-[#e1f1e8]">
            <Plus size={14} /> Add
          </button>
        </div>
      )}
      <div className="flex min-h-8 flex-wrap gap-2">
        {values.length === 0 ? (
          <span className="text-xs text-[#a2aea8]">Not added yet</span>
        ) : (
          values.map((value, index) => (
            <span key={`${value}-${index}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#dcebe3] bg-[#f2f8f4] px-2.5 py-1 text-[11px] font-medium text-[#4c7062]">
              {value}
              {editing && (
                <button
                  type="button"
                  onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
                  className="flex size-4 items-center justify-center rounded-full text-[#789185] hover:bg-[#e0eee6] hover:text-[#bd5b51]"
                  aria-label={`Remove ${value}`}
                >
                  <X size={11} />
                </button>
              )}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

const employmentOptions = ["Full-time", "Internship", "Part-time", "Remote"];

function createExperience(): ProfileExperience {
  return {
    id: crypto.randomUUID(),
    companyName: "",
    jobTitle: "",
    employmentType: "Full-time",
    startDate: "",
    endDate: "",
    description: "",
  };
}

function createProject(): ProfileProject {
  return {
    id: crypto.randomUUID(),
    title: "",
    description: "",
    technologies: [],
    githubUrl: "",
    demoUrl: "",
  };
}

function createCertification(): ProfileCertification {
  return {
    id: crypto.randomUUID(),
    name: "",
    organization: "",
    issueDate: "",
    credentialUrl: "",
  };
}

function completionPercentage(profile: UserProfile) {
  const completed = [
    profile.personal.fullName,
    profile.personal.email,
    profile.personal.phone,
    profile.personal.location,
    profile.personal.linkedinUrl,
    profile.personal.githubUrl,
    profile.personal.portfolioUrl,
    profile.education.college,
    profile.education.degree,
    profile.education.specialization,
    profile.education.currentYear,
    profile.education.graduationYear,
    profile.professional.careerStatus,
    profile.professional.yearsExperience,
    profile.professional.preferredRole,
    profile.professional.preferredLocation,
    profile.professional.employmentTypes.length > 0,
    profile.skills.technical.length > 0,
    profile.skills.programming.length > 0,
    profile.skills.tools.length > 0,
    profile.skills.soft.length > 0,
    profile.experience.length > 0,
    profile.projects.length > 0,
    profile.certifications.length > 0,
    profile.languages.length > 0,
    profile.summary,
  ].filter(Boolean).length;
  return Math.round((completed / 26) * 100);
}

export default function ProfilePage() {
  const { refreshUser, user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(() => structuredClone(emptyProfile));
  const [savedProfile, setSavedProfile] = useState<UserProfile>(() => structuredClone(emptyProfile));
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((loaded) => {
        if (active) {
          setProfile(loaded);
          setSavedProfile(structuredClone(loaded));
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load your saved profile.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const completion = useMemo(() => completionPercentage(profile), [profile]);

  const updatePersonal = (key: keyof UserProfile["personal"], value: string) => {
    setProfile((current) => ({
      ...current,
      personal: { ...current.personal, [key]: value },
    }));
  };

  const updateEducation = (key: keyof UserProfile["education"], value: string) => {
    setProfile((current) => ({
      ...current,
      education: { ...current.education, [key]: value },
    }));
  };

  const updateProfessional = (
    key: "currentRole" | "yearsExperience" | "preferredRole" | "preferredLocation",
    value: string,
  ) => {
    setProfile((current) => ({
      ...current,
      professional: { ...current.professional, [key]: value },
    }));
  };

  const updateExperience = (id: string, key: keyof ProfileExperience, value: string) => {
    setProfile((current) => ({
      ...current,
      experience: current.experience.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const updateProject = (
    id: string,
    key: keyof ProfileProject,
    value: string | string[],
  ) => {
    setProfile((current) => ({
      ...current,
      projects: current.projects.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const updateCertification = (
    id: string,
    key: keyof ProfileCertification,
    value: string,
  ) => {
    setProfile((current) => ({
      ...current,
      certifications: current.certifications.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const saveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await saveProfile(profile);
      const refreshedProfile = await loadProfile();
      await refreshUser();
      setProfile(refreshedProfile);
      setSavedProfile(structuredClone(refreshedProfile));
      setEditing(false);
      setNotice("Your profile changes were saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setNotice("");
    setUploadingPhoto(true);
    try {
      await uploadCurrentUserPicture(file);
      await refreshUser();
      setNotice("Your profile picture was updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your profile picture.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const changePassword = async () => {
    setError("");
    setNotice("");
    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }
    setChangingPassword(true);
    try {
      await updateCurrentUserPassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setNotice("Your password was changed successfully.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not change your password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const cancelEditing = () => {
    setProfile(structuredClone(savedProfile));
    setEditing(false);
    setError("");
    setNotice("");
  };

  const setSkillGroup = (group: keyof UserProfile["skills"], values: string[]) => {
    setProfile((current) => ({
      ...current,
      skills: { ...current.skills, [group]: values },
    }));
  };

  const toggleEmploymentType = (type: string) => {
    setProfile((profile) => ({
      ...profile,
      professional: {
        ...profile.professional,
        employmentTypes: profile.professional.employmentTypes.includes(type)
          ? profile.professional.employmentTypes.filter((value) => value !== type)
          : [...profile.professional.employmentTypes, type],
      },
    }));
  };

  return (
    <WorkspacePageShell active="profile">
      <form onSubmit={saveChanges} className="mx-auto max-w-[1180px] space-y-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#30927f] uppercase">
              Career workspace
            </p>
            <h1 className="mt-1.5 text-[27px] font-semibold tracking-[-0.045em] text-[#153d3f]">
              My Profile
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[#82918c]">
              Keep your personal, education, and career details ready for resume insights and job matches.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {editing ? (
              <>
                <button type="button" onClick={cancelEditing} disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e0eae4] bg-white px-3.5 text-xs font-semibold text-[#557067] hover:bg-[#f6faf8] disabled:opacity-60">
                  <X size={15} /> Cancel
                </button>
                <button type="submit" disabled={saving || loading} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white shadow-sm shadow-[#0d7771]/20 hover:bg-[#096862] disabled:cursor-wait disabled:opacity-60">
                  {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => { setEditing(true); setNotice(""); }} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white shadow-sm shadow-[#0d7771]/20 hover:bg-[#096862] disabled:opacity-60">
                <UserRound size={15} /> Edit profile
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-[#cce8d8] bg-[#eff9f2] px-4 py-3 text-sm text-[#327653]">
            <Check size={17} /> {notice}
            <button type="button" className="ml-auto" onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={16} /></button>
          </div>
        )}
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#f1d4ce] bg-[#fff4f1] px-4 py-3 text-sm text-[#9b423b]">
            <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}
        {loading && (
          <div className="flex items-center gap-2 rounded-xl border border-[#e7efea] bg-white px-4 py-3 text-sm text-[#768780]">
            <LoaderCircle size={16} className="animate-spin" /> Loading saved profile…
          </div>
        )}

        <section className="rounded-2xl border border-[#dcece3] bg-gradient-to-r from-[#e7f6ed] to-[#f3faf6] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-white text-[#27816a] shadow-sm">
                <CircleUserRound size={21} />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#214647]">Profile completion</p>
                <p className="mt-0.5 text-[11px] text-[#789087]">
                  {completion === 100 ? "Your profile is looking complete." : "Add a few details to get more relevant matches."}
                </p>
              </div>
            </div>
            <div className="flex min-w-[180px] items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-[#39a27e] transition-[width]" style={{ width: `${completion}%` }} />
              </div>
              <span className="min-w-10 text-right text-sm font-bold text-[#26735e]">{completion}%</span>
            </div>
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e7efea] bg-white p-4 shadow-[0_2px_8px_rgba(30,75,60,0.025)] sm:p-5">
          <UserAvatar size={72} />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-[#214647]">Profile photo</h2>
            <p className="mt-1 text-[11px] text-[#82918c]">
              {user?.profile_picture_url ? "Your photo appears in the account header." : "Add a photo to personalize your account."}
              {" "}PNG, JPEG, or WebP; up to 5 MB.
            </p>
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => void uploadPhoto(event)}
          />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            disabled={uploadingPhoto}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dcebe3] px-3.5 text-xs font-semibold text-[#34785f] hover:bg-[#f1f8f4] disabled:opacity-60"
          >
            {uploadingPhoto ? <LoaderCircle size={15} className="animate-spin" /> : <Upload size={15} />}
            {uploadingPhoto ? "Uploading…" : "Upload photo"}
          </button>
        </section>

        <div className="grid gap-4 xl:grid-cols-2">
          <SectionCard icon={UserRound} title="Personal information" description="Your contact details and professional links">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" value={profile.personal.fullName} onChange={(value) => updatePersonal("fullName", value)} placeholder="Your full name" required disabled={!editing} />
              <Field label="Email address" type="email" value={profile.personal.email} onChange={(value) => updatePersonal("email", value)} placeholder="you@example.com" required disabled={!editing} />
              <Field label="Phone number" type="tel" value={profile.personal.phone} onChange={(value) => updatePersonal("phone", value)} placeholder="+1 (555) 000-0000" disabled={!editing} />
              <Field label="Location" value={profile.personal.location} onChange={(value) => updatePersonal("location", value)} placeholder="City, country" disabled={!editing} />
              <Field label="LinkedIn profile URL" type="url" value={profile.personal.linkedinUrl} onChange={(value) => updatePersonal("linkedinUrl", value)} placeholder="https://linkedin.com/in/you" disabled={!editing} />
              <Field label="GitHub profile URL" type="url" value={profile.personal.githubUrl} onChange={(value) => updatePersonal("githubUrl", value)} placeholder="https://github.com/you" disabled={!editing} />
              <div className="sm:col-span-2">
                <Field label="Portfolio website URL" type="url" value={profile.personal.portfolioUrl} onChange={(value) => updatePersonal("portfolioUrl", value)} placeholder="https://yourportfolio.com" disabled={!editing} />
              </div>
            </div>
            {!editing && (
              <div className="mt-3 flex flex-wrap gap-3">
                {[
                  ["LinkedIn", profile.personal.linkedinUrl],
                  ["GitHub", profile.personal.githubUrl],
                  ["Portfolio", profile.personal.portfolioUrl],
                ].filter(([, url]) => Boolean(url)).map(([label, url]) => (
                  <a key={label} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#27816a] hover:underline">
                    <LinkIcon size={12} /> {label} <ArrowUpRight size={11} />
                  </a>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard icon={GraduationCap} title="Educational information" description="Your academic background">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="College / university" value={profile.education.college} onChange={(value) => updateEducation("college", value)} placeholder="Institution name" disabled={!editing} />
              </div>
              <Field label="Degree" value={profile.education.degree} onChange={(value) => updateEducation("degree", value)} placeholder="Bachelor's, Master's…" disabled={!editing} />
              <Field label="Department / specialization" value={profile.education.specialization} onChange={(value) => updateEducation("specialization", value)} placeholder="Computer science" disabled={!editing} />
              <Field label="Current year of study" value={profile.education.currentYear} onChange={(value) => updateEducation("currentYear", value)} placeholder="Final year / Graduated" disabled={!editing} />
              <Field label="Graduation year" value={profile.education.graduationYear} onChange={(value) => updateEducation("graduationYear", value)} placeholder="2026" disabled={!editing} />
              <Field label="CGPA / percentage (optional)" value={profile.education.grade} onChange={(value) => updateEducation("grade", value)} placeholder="8.5 / 10" disabled={!editing} />
            </div>
          </SectionCard>

          <SectionCard icon={BriefcaseBusiness} title="Professional information" description="Your current status and what you are looking for">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold text-[#60766d]">Current career status</span>
                <select
                  value={profile.professional.careerStatus}
                  disabled={!editing}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      professional: {
                        ...current.professional,
                        careerStatus: event.target.value as CareerStatus,
                      },
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-[#e3ece6] bg-white px-3 text-sm text-[#31514a] outline-none focus:border-[#65ad91] focus:ring-2 focus:ring-[#d9efe2] disabled:bg-[#f7faf8]"
                >
                  <option value="">Select status</option><option>Student</option><option>Fresher</option><option>Experienced</option>
                </select>
              </label>
              <Field label="Current job role (optional)" value={profile.professional.currentRole} onChange={(value) => updateProfessional("currentRole", value)} placeholder="e.g. Product designer" disabled={!editing} />
              <Field label="Years of experience" type="number" value={profile.professional.yearsExperience} onChange={(value) => updateProfessional("yearsExperience", value)} placeholder="0" disabled={!editing} />
              <Field label="Preferred job role" value={profile.professional.preferredRole} onChange={(value) => updateProfessional("preferredRole", value)} placeholder="e.g. UX designer" disabled={!editing} />
              <div className="sm:col-span-2">
                <Field label="Preferred job location" value={profile.professional.preferredLocation} onChange={(value) => updateProfessional("preferredLocation", value)} placeholder="Remote, city, or region" disabled={!editing} />
              </div>
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-[11px] font-semibold text-[#60766d]">Preferred employment type</legend>
                <div className="flex flex-wrap gap-2">
                  {employmentOptions.map((type) => {
                    const selected = profile.professional.employmentTypes.includes(type);
                    return editing ? (
                      <label key={type} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] ${selected ? "border-[#b8dfc9] bg-[#eff8f2] text-[#32775f]" : "border-[#e5ede8] text-[#71847b]"}`}>
                        <input type="checkbox" checked={selected} onChange={() => toggleEmploymentType(type)} className="accent-[#228a6f]" />
                        {type}
                      </label>
                    ) : selected ? (
                      <span key={type} className="rounded-full border border-[#dcebe3] bg-[#f2f8f4] px-3 py-1.5 text-[11px] text-[#4c7062]">{type}</span>
                    ) : null;
                  })}
                  {!editing && profile.professional.employmentTypes.length === 0 && <span className="text-xs text-[#a2aea8]">Not added yet</span>}
                </div>
              </fieldset>
            </div>
          </SectionCard>

          <SectionCard icon={Wrench} title="Skills" description="Add and remove your skills as they grow">
            <div className="space-y-4">
              <TagEditor label="Technical skills" values={profile.skills.technical} editing={editing} placeholder="e.g. Data analysis" onChange={(values) => setSkillGroup("technical", values)} />
              <TagEditor label="Programming languages" values={profile.skills.programming} editing={editing} placeholder="e.g. TypeScript" onChange={(values) => setSkillGroup("programming", values)} />
              <TagEditor label="Tools and technologies" values={profile.skills.tools} editing={editing} placeholder="e.g. Figma" onChange={(values) => setSkillGroup("tools", values)} />
              <TagEditor label="Soft skills" values={profile.skills.soft} editing={editing} placeholder="e.g. Communication" onChange={(values) => setSkillGroup("soft", values)} />
            </div>
          </SectionCard>

          <SectionCard icon={BriefcaseBusiness} title="Work experience" description="Add your relevant roles and responsibilities">
            <div className="space-y-3">
              {profile.experience.length === 0 && <p className="text-xs text-[#a2aea8]">No work experience added yet.</p>}
              {profile.experience.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#e8efeb] bg-[#fbfdfb] p-3.5">
                  {editing ? (
                    <>
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#527367]">Experience entry</span>
                        <button type="button" onClick={() => setProfile((current) => ({ ...current, experience: current.experience.filter((entry) => entry.id !== item.id) }))} aria-label="Remove experience entry" className="flex size-8 items-center justify-center rounded-lg text-[#b66b61] hover:bg-[#fff0ee]"><Trash2 size={15} /></button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Company name" value={item.companyName} onChange={(value) => updateExperience(item.id, "companyName", value)} placeholder="Company" />
                        <Field label="Job title" value={item.jobTitle} onChange={(value) => updateExperience(item.id, "jobTitle", value)} placeholder="Role" />
                        <Field label="Employment type" value={item.employmentType} onChange={(value) => updateExperience(item.id, "employmentType", value)} placeholder="Full-time" />
                        <Field label="Start date" type="month" value={item.startDate} onChange={(value) => updateExperience(item.id, "startDate", value)} />
                        <Field label="End date" type="month" value={item.endDate} onChange={(value) => updateExperience(item.id, "endDate", value)} placeholder="Present" />
                        <div className="sm:col-span-2"><Field label="Responsibilities" value={item.description} onChange={(value) => updateExperience(item.id, "description", value)} placeholder="Briefly describe your responsibilities and impact" multiline /></div>
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DisplayValue label="Company" value={item.companyName} />
                      <DisplayValue label="Job title" value={item.jobTitle} />
                      <DisplayValue label="Employment type" value={item.employmentType} />
                      <DisplayValue label="Dates" value={[item.startDate, item.endDate].filter(Boolean).join(" – ")} />
                      <div className="sm:col-span-2"><DisplayValue label="Responsibilities" value={item.description} /></div>
                    </div>
                  )}
                </div>
              ))}
              {editing && <button type="button" onClick={() => setProfile((current) => ({ ...current, experience: [...current.experience, createExperience()] }))} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-[#bcd8c8] px-3 text-xs font-semibold text-[#34785f] hover:bg-[#f1f8f4]"><Plus size={14} /> Add experience</button>}
            </div>
          </SectionCard>

          <SectionCard icon={LinkIcon} title="Projects" description="Highlight selected personal or academic projects">
            <div className="space-y-3">
              {profile.projects.length === 0 && <p className="text-xs text-[#a2aea8]">No projects added yet.</p>}
              {profile.projects.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#e8efeb] bg-[#fbfdfb] p-3.5">
                  {editing ? (
                    <>
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#527367]">Project entry</span>
                        <button type="button" onClick={() => setProfile((current) => ({ ...current, projects: current.projects.filter((entry) => entry.id !== item.id) }))} aria-label="Remove project" className="flex size-8 items-center justify-center rounded-lg text-[#b66b61] hover:bg-[#fff0ee]"><Trash2 size={15} /></button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2"><Field label="Project title" value={item.title} onChange={(value) => updateProject(item.id, "title", value)} placeholder="Project name" /></div>
                        <div className="sm:col-span-2"><Field label="Short project description" value={item.description} onChange={(value) => updateProject(item.id, "description", value)} placeholder="What does it do?" multiline /></div>
                        <div className="sm:col-span-2"><TagEditor label="Technologies used" values={item.technologies} editing={editing} placeholder="e.g. React" onChange={(values) => updateProject(item.id, "technologies", values)} /></div>
                        <Field label="Project GitHub URL (optional)" type="url" value={item.githubUrl} onChange={(value) => updateProject(item.id, "githubUrl", value)} placeholder="https://github.com/…" />
                        <Field label="Live demo URL (optional)" type="url" value={item.demoUrl} onChange={(value) => updateProject(item.id, "demoUrl", value)} placeholder="https://…" />
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DisplayValue label="Project title" value={item.title} />
                      <DisplayValue label="Technologies" value={item.technologies.join(", ")} />
                      <div className="sm:col-span-2"><DisplayValue label="Description" value={item.description} /></div>
                      <DisplayValue label="GitHub" value={item.githubUrl} />
                      <DisplayValue label="Live demo" value={item.demoUrl} />
                    </div>
                  )}
                </div>
              ))}
              {editing && <button type="button" onClick={() => setProfile((current) => ({ ...current, projects: [...current.projects, createProject()] }))} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-[#bcd8c8] px-3 text-xs font-semibold text-[#34785f] hover:bg-[#f1f8f4]"><Plus size={14} /> Add project</button>}
            </div>
          </SectionCard>

          <SectionCard icon={GraduationCap} title="Certifications" description="Add credentials and professional learning">
            <div className="space-y-3">
              {profile.certifications.length === 0 && <p className="text-xs text-[#a2aea8]">No certifications added yet.</p>}
              {profile.certifications.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#e8efeb] bg-[#fbfdfb] p-3.5">
                  {editing ? (
                    <>
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#527367]">Certification entry</span>
                        <button type="button" onClick={() => setProfile((current) => ({ ...current, certifications: current.certifications.filter((entry) => entry.id !== item.id) }))} aria-label="Remove certification" className="flex size-8 items-center justify-center rounded-lg text-[#b66b61] hover:bg-[#fff0ee]"><Trash2 size={15} /></button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Certification name" value={item.name} onChange={(value) => updateCertification(item.id, "name", value)} placeholder="Certification" />
                        <Field label="Issuing organization" value={item.organization} onChange={(value) => updateCertification(item.id, "organization", value)} placeholder="Organization" />
                        <Field label="Issue date" type="month" value={item.issueDate} onChange={(value) => updateCertification(item.id, "issueDate", value)} />
                        <Field label="Credential URL (optional)" type="url" value={item.credentialUrl} onChange={(value) => updateCertification(item.id, "credentialUrl", value)} placeholder="https://…" />
                      </div>
                    </>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DisplayValue label="Certification" value={item.name} />
                      <DisplayValue label="Issuing organization" value={item.organization} />
                      <DisplayValue label="Issue date" value={item.issueDate} />
                      <DisplayValue label="Credential URL" value={item.credentialUrl} />
                    </div>
                  )}
                </div>
              ))}
              {editing && <button type="button" onClick={() => setProfile((current) => ({ ...current, certifications: [...current.certifications, createCertification()] }))} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-[#bcd8c8] px-3 text-xs font-semibold text-[#34785f] hover:bg-[#f1f8f4]"><Plus size={14} /> Add certification</button>}
            </div>
          </SectionCard>

          <SectionCard icon={UserRound} title="Additional information" description="A brief professional summary and languages you know">
            <div className="space-y-4">
              <TagEditor label="Languages known" values={profile.languages} editing={editing} placeholder="e.g. English" onChange={(values) => setProfile((current) => ({ ...current, languages: values }))} />
              <Field label="Career objective / professional summary" value={profile.summary} onChange={(value) => setProfile((current) => ({ ...current, summary: value }))} placeholder="A short overview of your background and career goals" multiline disabled={!editing} />
            </div>
          </SectionCard>

          <SectionCard icon={LockKeyhole} title="Change password" description="Choose a new password for your account">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Current password" type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
              <Field label="New password" type="password" value={newPassword} onChange={setNewPassword} minLength={8} autoComplete="new-password" />
              <Field label="Confirm new password" type="password" value={confirmNewPassword} onChange={setConfirmNewPassword} minLength={8} autoComplete="new-password" />
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => void changePassword()}
                  disabled={changingPassword || !currentPassword || newPassword.length < 8 || !confirmNewPassword}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white hover:bg-[#096862] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {changingPassword ? <LoaderCircle size={15} className="animate-spin" /> : <LockKeyhole size={15} />}
                  {changingPassword ? "Updating…" : "Update password"}
                </button>
              </div>
            </div>
          </SectionCard>
        </div>

        {editing && (
          <div className="sticky bottom-3 flex justify-end gap-2 rounded-2xl border border-[#dfeae3] bg-white/95 p-3 shadow-lg backdrop-blur">
            <button type="button" onClick={cancelEditing} disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e0eae4] px-4 text-xs font-semibold text-[#557067] hover:bg-[#f6faf8] disabled:opacity-60">
              <X size={15} /> Cancel
            </button>
            <button type="submit" disabled={saving || loading} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white hover:bg-[#096862] disabled:cursor-wait disabled:opacity-60">
              {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 text-[10px] text-[#97a49d]">
          <span>Manage the personal and career information connected to your account.</span>
          <span className="inline-flex items-center gap-1"><Check size={12} /> Profile synced to your account</span>
        </footer>
      </form>
    </WorkspacePageShell>
  );
}
