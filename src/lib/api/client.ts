/**
 * Thin client for the Ultrivly API.
 *
 * Requests go to this app's own origin and are forwarded to the backend by the
 * /api rewrite in next.config.ts, so the browser sends the session cookie and
 * a same-origin Origin header.
 *
 * The OpenAPI document (generated into schema.d.ts by `npm run gen:api`) is the
 * reference for request bodies, but it leaves most responses untyped, has two
 * different schemas both named LinkRequest, and omits the portal and
 * permissions routes. Rather than fight it on every call, this client takes a
 * plain path and the response type from ./types.
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | boolean | string[] | null | undefined>;

export function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    if (Array.isArray(value)) {
      // The backend reads list filters such as ?status=new,open as comma-separated.
      if (value.length) params.set(key, value.join(","));
    } else params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

interface Options {
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  /** Raw request body, such as a File for attachment uploads. */
  raw?: BodyInit;
}

async function request<T>(method: string, path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = { ...options.headers };
  let body: BodyInit | undefined = options.raw;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  if (method === "POST" && path.startsWith("/api/v1/orgs/") && !headers["Idempotency-Key"]) {
    // Lets the backend replay instead of repeating a create if the browser retries.
    headers["Idempotency-Key"] = crypto.randomUUID();
  }

  let response: Response;
  try {
    response = await fetch(withQuery(path, options.query), {
      method,
      headers,
      body,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "network", "Can’t reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    let code = "unknown";
    let message = `Request failed (${response.status})`;
    let field: string | undefined;
    try {
      const data = (await response.json()) as { error?: { code?: string; message?: string; field?: string } };
      code = data.error?.code ?? code;
      message = data.error?.message ?? message;
      field = data.error?.field;
    } catch {}
    if (response.status === 429) {
      const wait = response.headers.get("retry-after");
      message = wait ? `Too many attempts. Try again in ${wait} seconds.` : "Too many attempts. Try again shortly.";
    }
    if (response.status === 403 && code === "forbidden") message = "You don’t have permission to do that.";
    throw new ApiError(response.status, code, message, field);
  }

  if (response.status === 204) return undefined as T;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) return undefined as T;
  return (await response.json()) as T;
}

export const http = {
  get: <T>(path: string, query?: Query) => request<T>("GET", path, { query }),
  post: <T = void>(path: string, body?: unknown, options?: Omit<Options, "body">) =>
    request<T>("POST", path, { ...options, body }),
  patch: <T = void>(path: string, body: unknown) => request<T>("PATCH", path, { body }),
  put: <T = void>(path: string, body?: unknown) => request<T>("PUT", path, { body }),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
  upload: <T>(path: string, file: File, query?: Query) =>
    request<T>("POST", path, {
      query,
      raw: file,
      headers: { "Content-Type": file.type || "application/octet-stream" },
    }),
};

/** Path prefix for one organization's API. */
export const org = (orgId: string) => `/api/v1/orgs/${orgId}`;
