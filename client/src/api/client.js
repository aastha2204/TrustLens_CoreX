const RAW_API_BASE = (import.meta.env.VITE_API_URL || "").trim();
export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, "");

export function apiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = null, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors || {};
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const { body, headers, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const init = {
    credentials: "include",
    headers: {
      ...(!isFormData && body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body !== undefined
      ? { body: isFormData ? body : JSON.stringify(body) }
      : {}),
    ...rest,
  };

  let response;
  try {
    response = await fetch(apiUrl(path), init);
  } catch {
    throw new ApiError(
      API_BASE_URL
        ? `Could not reach the TrustLens API at ${API_BASE_URL}.`
        : "Could not reach the TrustLens server. Ensure the backend is running on port 5000.",
      { status: 0 }
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, {
      status: response.status,
      fieldErrors: data?.fieldErrors || {},
      data,
    });
  }

  return data;
}
