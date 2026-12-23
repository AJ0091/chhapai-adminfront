export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(method, path, body) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    cache: "no-store",
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (res.status === 401 && typeof window !== "undefined" && !path.startsWith("/auth/")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- hard reload on expired session
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  if (!res.ok || json?.success === false) {
    // a non-JSON 5xx means the rewrite could not reach the API server at all
    const fallback = !json && res.status >= 500 ? "Cannot reach the API server. Make sure it is running (cd api && npm run dev)." : `Request failed (${res.status})`;
    throw new ApiError(res.status, json?.message || fallback, json?.errors);
  }
  return json;
}

export function qs(params = {}) {
  const s = new URLSearchParams();
  for (const [k, val] of Object.entries(params)) if (val !== undefined && val !== null && val !== "") s.set(k, val);
  const str = s.toString();
  return str ? `?${str}` : "";
}

export const api = {
  get: (path, params) => request("GET", path + qs(params)),
  post: (path, body = {}) => request("POST", path, body),
  put: (path, body = {}) => request("PUT", path, body),
  del: (path) => request("DELETE", path),
  /** multipart upload; `formData` is a FormData */
  upload: (path, formData) => request("POST", path, formData),
};
