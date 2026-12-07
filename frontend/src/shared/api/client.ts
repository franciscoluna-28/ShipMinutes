export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

type ApiErrorOptions = {
  status?: number;
  requestId?: string;
};

export class ApiError extends Error {
  readonly status?: number;
  readonly requestId?: string;

  constructor(message: string, options: ApiErrorOptions = {}) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.requestId = options.requestId;
  }
}

function messageFromBody(body: unknown): string | null {
  if (
    body &&
    typeof body === "object" &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }
  return null;
}

function requestIdFrom(response?: Response): string | undefined {
  return response?.headers.get("x-request-id") ?? undefined;
}

export function toApiError(error: unknown, response?: Response): ApiError {
  if (error instanceof ApiError) return error;
  const message =
    messageFromBody(error) ??
    (error instanceof Error && error.message ? error.message : "Request failed");
  return new ApiError(message, {
    status: response?.status,
    requestId: requestIdFrom(response),
  });
}

export async function apiErrorFromResponse(res: Response): Promise<ApiError> {
  let message: string | null = null;
  try {
    message = messageFromBody(await res.json());
  } catch {
    // Non-JSON body; fall back to the status code below.
  }
  return new ApiError(message ?? `Request failed: ${res.status}`, {
    status: res.status,
    requestId: requestIdFrom(res),
  });
}

export function errorMessage(
  error: unknown,
  fallback = "Request failed",
): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    throw toApiError(error);
  }

  if (response.status === 401 && typeof window !== "undefined") {
    const isAuthRequest = path.startsWith("/api/v1/auth/");
    const isLoginPage = window.location.pathname === "/login";
    if (!isAuthRequest && !isLoginPage) {
      const next = encodeURIComponent(
        `${window.location.pathname}${window.location.search}`,
      );
      window.location.href = `/login?next=${next}`;
    }
  }

  if (!response.ok) throw await apiErrorFromResponse(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
