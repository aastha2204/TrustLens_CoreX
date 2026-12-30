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
    response = await fetch(path, init);
  } catch {
    throw new ApiError(
      "Could not reach the TrustLens server. Ensure the backend is running on port 5000.",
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
