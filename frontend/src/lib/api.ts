const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let baseUrl: string;
  try {
    const url = new URL(API_URL, window.location.origin);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new ApiError(
        "NEXT_PUBLIC_API_URL must use HTTPS or a same-origin path in production.",
        0,
      );
    }
    baseUrl = url.toString().replace(/\/$/, "");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("NEXT_PUBLIC_API_URL must be a valid URL or same-origin path.", 0);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("Unable to reach the Travel Buddy service. Please try again.", 0);
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail)) {
        message = body.detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(" ");
      }
    } catch {
      message = response.statusText || message;
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
