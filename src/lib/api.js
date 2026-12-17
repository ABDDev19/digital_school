const configuredBase = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "");
export const API_BASE_URL = configuredBase || "";

export function apiAssetUrl(path) {
  return path?.startsWith("/") ? `${API_BASE_URL}${path}` : path;
}

export async function apiRequest(path, options = {}) {
  const { body, headers, ...requestOptions } = options;
  const endpoint = API_BASE_URL ? `${API_BASE_URL}${path}` : path;
  const response = await fetch(endpoint, {
    ...requestOptions,
    credentials: "include",
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (response.status === 204) return null;
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("The API route is not connected. Deploy the backend and check the same-origin /api rewrite.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.error?.message || "The request could not be completed.");
    error.status = response.status;
    error.code = payload?.error?.code;
    error.fields = payload?.error?.fields;
    throw error;
  }
  return payload;
}
