import { readStored, writeStored } from "./store";

const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Envelope<T> = {
  success: boolean;
  message: string;
  data?: T;
  detail?: string;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

export async function api<T = void>(
  path: string,
  { method = "GET", body }: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  const token = readStored("token");
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ApiError(0, "network");
  }

  if (response.status === 401 && token && readStored("token") === token) {
    writeStored("token", null);
  }

  const envelope: Envelope<T> | null = await response.json().catch(() => null);
  if (!response.ok || !envelope?.success) {
    throw new ApiError(
      response.status,
      envelope?.message ?? response.statusText,
      envelope?.detail,
      Number(response.headers.get("Retry-After")) || undefined,
    );
  }
  return envelope.data as T;
}
