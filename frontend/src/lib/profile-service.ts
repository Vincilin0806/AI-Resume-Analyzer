export type CareerStatus = "" | "Student" | "Fresher" | "Experienced";

export type ProfileExperience = {
  id: string;
  companyName: string;
  jobTitle: string;
  employmentType: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type ProfileProject = {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  githubUrl: string;
  demoUrl: string;
};

export type ProfileCertification = {
  id: string;
  name: string;
  organization: string;
  issueDate: string;
  credentialUrl: string;
};

export type UserProfile = {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
  };
  education: {
    college: string;
    degree: string;
    specialization: string;
    currentYear: string;
    graduationYear: string;
    grade: string;
  };
  professional: {
    careerStatus: CareerStatus;
    currentRole: string;
    yearsExperience: string;
    preferredRole: string;
    preferredLocation: string;
    employmentTypes: string[];
  };
  skills: {
    technical: string[];
    programming: string[];
    tools: string[];
    soft: string[];
  };
  experience: ProfileExperience[];
  projects: ProfileProject[];
  certifications: ProfileCertification[];
  languages: string[];
  summary: string;
};

export const emptyProfile: UserProfile = {
  personal: {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
  },
  education: {
    college: "",
    degree: "",
    specialization: "",
    currentYear: "",
    graduationYear: "",
    grade: "",
  },
  professional: {
    careerStatus: "",
    currentRole: "",
    yearsExperience: "",
    preferredRole: "",
    preferredLocation: "",
    employmentTypes: [],
  },
  skills: { technical: [], programming: [], tools: [], soft: [] },
  experience: [],
  projects: [],
  certifications: [],
  languages: [],
  summary: "",
};

const STORAGE_KEY = "nextstep-profile-v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasStringFields(value: unknown, fields: string[]) {
  return isRecord(value) && fields.every((field) => typeof value[field] === "string");
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isUserProfile(value: unknown): value is UserProfile {
  if (!isRecord(value)) return false;
  const { personal, education, professional, skills } = value;
  if (
    !hasStringFields(personal, [
      "fullName",
      "email",
      "phone",
      "location",
      "linkedinUrl",
      "githubUrl",
      "portfolioUrl",
    ]) ||
    !hasStringFields(education, [
      "college",
      "degree",
      "specialization",
      "currentYear",
      "graduationYear",
      "grade",
    ]) ||
    !hasStringFields(professional, [
      "currentRole",
      "yearsExperience",
      "preferredRole",
      "preferredLocation",
    ]) ||
    !isRecord(professional) ||
    !["", "Student", "Fresher", "Experienced"].includes(String(professional.careerStatus)) ||
    !isStringArray(professional.employmentTypes) ||
    !isRecord(skills) ||
    !["technical", "programming", "tools", "soft"].every((key) =>
      isStringArray(skills[key]),
    ) ||
    !isStringArray(value.languages) ||
    typeof value.summary !== "string" ||
    !Array.isArray(value.experience) ||
    !Array.isArray(value.projects) ||
    !Array.isArray(value.certifications)
  ) {
    return false;
  }

  const validExperience = value.experience.every((entry) =>
    hasStringFields(entry, [
      "id",
      "companyName",
      "jobTitle",
      "employmentType",
      "startDate",
      "endDate",
      "description",
    ]),
  );
  const validProjects = value.projects.every(
    (entry) =>
      hasStringFields(entry, ["id", "title", "description", "githubUrl", "demoUrl"]) &&
      isRecord(entry) &&
      isStringArray(entry.technologies),
  );
  const validCertifications = value.certifications.every((entry) =>
    hasStringFields(entry, ["id", "name", "organization", "issueDate", "credentialUrl"]),
  );

  return validExperience && validProjects && validCertifications;
}

// Backend integration point: replace localStorage reads and writes with the user's profile API once it exists.
export async function loadProfile(): Promise<UserProfile> {
  if (typeof window === "undefined") {
    throw new Error("Profile storage is available only in the browser.");
  }
  const value = window.localStorage.getItem(STORAGE_KEY);
  if (!value) return structuredClone(emptyProfile);

  try {
    const parsed: unknown = JSON.parse(value);
    if (!isUserProfile(parsed)) {
      throw new Error("Saved profile has an unexpected format.");
    }
    return parsed;
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Could not read the saved profile: ${error.message}`
        : "Could not read the saved profile.",
    );
  }
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Profile storage is available only in the browser.");
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}
