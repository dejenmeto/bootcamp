const BASE = import.meta.env.VITE_API_BASE ?? "/api";

let accessToken = null;
let refreshHandler = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function setRefreshHandler(fn) {
  refreshHandler = fn;
}

async function request(
  path,
  { method = "GET", body, headers = {}, _retry = false } = {},
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20_000);

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw Object.assign(new Error("Request timed out."), {
        code: "TIMEOUT",
        status: 0,
      });
    }
    throw Object.assign(new Error("Network error. Cannot reach the server."), {
      code: "NETWORK_ERROR",
      status: 0,
    });
  }
  clearTimeout(timeoutId);

  if ([502, 503, 504].includes(res.status) && !_retry) {
    throw Object.assign(new Error(`Server unreachable (${res.status}).`), {
      code: "BAD_GATEWAY",
      status: res.status,
    });
  }

  if (res.status === 401 && !_retry && refreshHandler) {
    const refreshed = await refreshHandler();
    if (refreshed) {
      return request(path, { method, body, headers, _retry: true });
    }
  }

  const json = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(
      json?.error?.message ?? `Request failed (${res.status})`,
    );
    err.code = json?.error?.code ?? "REQUEST_FAILED";
    err.status = res.status;
    err.details = json?.error?.details;
    throw err;
  }

  return json;
}

async function requestData(path, opts) {
  const json = await request(path, opts);
  return json?.data ?? null;
}

async function requestPaged(path, opts) {
  const json = await request(path, opts);
  return { data: json?.data ?? [], meta: json?.meta ?? null };
}

export const api = {
  get: (path) => requestData(path),
  post: (path, body) => requestData(path, { method: "POST", body }),
  put: (path, body) => requestData(path, { method: "PUT", body }),
  patch: (path, body) => requestData(path, { method: "PATCH", body }),
  delete: (path) => requestData(path, { method: "DELETE" }),
  getPaged: (path) => requestPaged(path),
};

export function getAccessToken() {
  return accessToken;
}
export const userService = {
  // ... existing
  updateMe: (payload) => api.patch("/users/me", payload),
};
