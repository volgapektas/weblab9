const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export async function request(path, options = {}) {
  const {
    body,
    headers,
    includeMeta = false,
    skipAuth = false,
    ...restOptions
  } = options;

  const finalHeaders = {
    ...(headers || {}),
  };

  const sentToken = !skipAuth && Boolean(authToken);
  if (sentToken) {
    finalHeaders.Authorization = `Bearer ${authToken}`;
  }

  const fetchOptions = {
    ...restOptions,
    headers: finalHeaders,
  };

  if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${path}`, fetchOptions);

  if (response.status === 401 && sentToken && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (response.status === 204) {
    return includeMeta ? { data: null, response } : null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    let message =
      data && data.error
        ? data.error
        : `Request failed with status ${response.status}`;

    if (Array.isArray(data?.details) && data.details.length > 0) {
      message = `${message}: ${data.details.join(" · ")}`;
    }

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return includeMeta ? { data, response } : data;
}
