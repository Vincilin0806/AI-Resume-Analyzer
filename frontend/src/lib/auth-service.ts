import { apiError, apiFetch } from "@/lib/api-client";

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
  department: string;
  college_name: string;
  academic_year: string;
  phone_number: string;
  profile_picture_url: string | null;
  profile_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type RegistrationInput = {
  full_name: string;
  email: string;
  password: string;
  department: string;
  college_name: string;
  academic_year: string;
};

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiFetch("/api/users/me", { cache: "no-store" });
  if (!response.ok) throw await apiError(response, "account service");
  return (await response.json()) as AuthUser;
}

export async function registerUser(input: RegistrationInput): Promise<AuthUser> {
  const response = await apiFetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "account service");
  return (await response.json()) as AuthUser;
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  const response = await apiFetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw await apiError(response, "account service");
  return (await response.json()) as AuthUser;
}

export async function logoutUser(): Promise<void> {
  const response = await apiFetch("/api/auth/logout", { method: "POST" });
  if (!response.ok) throw await apiError(response, "account service");
}

export async function updateCurrentUser(
  input: Record<string, unknown>,
): Promise<AuthUser> {
  const response = await apiFetch("/api/users/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "account service");
  return (await response.json()) as AuthUser;
}

export async function uploadCurrentUserPicture(file: File): Promise<AuthUser> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiFetch("/api/users/me/profile-picture", {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw await apiError(response, "account service");
  return (await response.json()) as AuthUser;
}

export async function updateCurrentUserPassword(
  current_password: string,
  new_password: string,
): Promise<void> {
  const response = await apiFetch("/api/users/me/password", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ current_password, new_password }),
  });
  if (!response.ok) throw await apiError(response, "account service");
}
