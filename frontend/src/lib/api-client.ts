export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(path: string) {
  const defaultOrigin =
    typeof window === "undefined"
      ? "http://localhost:8000"
      : `${window.location.protocol}//${window.location.hostname}:8000`;
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? defaultOrigin;
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

export function apiFetch(path: string, init: RequestInit = {}) {
  return fetch(apiUrl(path), {
    ...init,
    credentials: "include",
  });
}

export async function apiError(response: Response, service: string): Promise<ApiError> {
  try {
    const body = (await response.json()) as { detail?: string };
    if (body.detail) return new ApiError(body.detail, response.status);
  } catch {
    // Use the status message for non-JSON responses.
  }
  return new ApiError(`The ${service} returned ${response.status}.`, response.status);
}
