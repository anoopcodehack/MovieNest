const API_BASE = (process.env.REACT_APP_API_URL || "").replace(/\/$/, "");

export async function apiFetch(path, options = {}) {
  const { headers = {}, body, ...rest } = options;

  const isJsonBody = body && typeof body === "object" && !(body instanceof FormData);

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...rest,
    headers: {
      ...(isJsonBody ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: isJsonBody ? JSON.stringify(body) : body,
  });

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }

  return data;
}
