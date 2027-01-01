// Shared helpers for the Infinall AI Web dashboard.
// Loaded before any other dashboard script (see web/index.html).

function accessToken() {
  const input = document.getElementById("access-token");
  return input && typeof input.value === "string" ? input.value.trim() : "";
}

function authHeaders() {
  const token = accessToken();
  return token ? { Authorization: "Bearer " + token } : {};
}

async function apiFetch(path, options = {}, { errorPrefix = "La solicitud falló" } = {}) {
  const headers = { ...authHeaders(), ...(options.headers || {}) };
  if (options.body !== undefined && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || errorPrefix + " (HTTP " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  return data;
}

// Translates a caught API error into a friendly Spanish message while
// keeping per-file wording via the labels argument.
function describeError(error, {
  unauthorized,
  forbidden,
  notFound,
  limited,
  serverError,
  unreachable,
  fallback
} = {}) {
  const status = Number(error?.status || 0);
  if (status === 401) return unauthorized;
  if (status === 403) return forbidden;
  if (status === 404) return notFound;
  if (status === 429) return limited;
  if (status >= 500) return serverError.replace("{status}", status);
  if (!status) return unreachable;
  return error?.message || fallback || "La solicitud no pudo completarse.";
}
