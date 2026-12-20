const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const TOKEN_KEY = "utd-auth";

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const readFrom = (storage) => {
  try {
    const raw = storage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeTo = (storage, tokens) => {
  try {
    if (tokens) {
      storage.setItem(TOKEN_KEY, JSON.stringify(tokens));
    } else {
      storage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode); the in-memory session still works
    // until the page reloads.
  }
};

export const readTokens = () =>
  readFrom(window.localStorage) || readFrom(window.sessionStorage);

export const writeTokens = (tokens, persist = true) => {
  if (!tokens) {
    clearTokens();
    return;
  }
  if (persist) {
    writeTo(window.localStorage, tokens);
    writeTo(window.sessionStorage, null);
  } else {
    writeTo(window.sessionStorage, tokens);
    writeTo(window.localStorage, null);
  }
};

export const clearTokens = () => {
  writeTo(window.localStorage, null);
  writeTo(window.sessionStorage, null);
};

const parseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const messageFromData = (data, fallback) => {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data.detail === "string") return data.detail;
  if (typeof data === "object") {
    const messages = [];
    for (const value of Object.values(data)) {
      if (Array.isArray(value)) messages.push(...value.map(String));
      else if (typeof value === "string") messages.push(value);
      else if (value && typeof value === "object") {
        messages.push(...Object.values(value).flat().map(String));
      }
    }
    if (messages.length) return messages.join(" ");
  }
  return fallback;
};

export const extractErrorMessage = (error, fallback) => {
  if (error instanceof ApiError) {
    return messageFromData(error.data, error.message || fallback);
  }
  return error?.message || fallback;
};

let refreshPromise = null;

async function refreshTokens() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const tokens = readTokens();
      if (!tokens?.refresh) {
        throw new ApiError("You need to sign in again.", 401);
      }
      const storedLocally = Boolean(readFrom(window.localStorage));
      let response;
      try {
        response = await fetch(`${API_BASE}/account/token/refresh/`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh: tokens.refresh }),
        });
      } catch {
        throw new ApiError("Unable to reach the server. Please try again.", 0);
      }
      const data = await parseBody(response);
      if (!response.ok) {
        clearTokens();
        window.dispatchEvent(new Event("utd-auth-expired"));
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
          data,
        );
      }
      const next = {
        access: data.access,
        refresh: data.refresh || tokens.refresh,
      };
      writeTokens(next, storedLocally);
      return next;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function request(
  path,
  { method = "GET", body, headers = {}, auth = true, retry = true } = {},
) {
  const perform = async (accessToken) => {
    const requestHeaders = {
      Accept: "application/json",
      ...headers,
    };
    if (body !== undefined) {
      requestHeaders["Content-Type"] = "application/json";
    }
    if (auth && accessToken) {
      requestHeaders.Authorization = `Bearer ${accessToken}`;
    }
    try {
      return await fetch(`${API_BASE}${path}`, {
        method,
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(
        "Unable to reach the server. Check your connection and try again.",
        0,
      );
    }
  };

  const tokens = readTokens();
  let response = await perform(tokens?.access);

  if (response.status === 401 && auth && retry && tokens?.refresh) {
    let refreshed;
    try {
      refreshed = await refreshTokens();
    } catch (error) {
      if (error instanceof ApiError && !error.status) throw error;
      throw new ApiError(
        "Your session has expired. Please sign in again.",
        401,
      );
    }
    response = await perform(refreshed.access);
  }

  const data = await parseBody(response);
  if (!response.ok) {
    throw new ApiError(
      messageFromData(data, `Request failed (${response.status}).`),
      response.status,
      data,
    );
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request("/account/register/", {
      method: "POST",
      body: payload,
      auth: false,
      retry: false,
    }),
  login: (payload) =>
    request("/account/login/", {
      method: "POST",
      body: payload,
      auth: false,
      retry: false,
    }),
  logout: (refresh) =>
    request("/account/logout/", {
      method: "POST",
      body: { refresh },
      retry: false,
    }),
  me: () => request("/account/me/"),
  updateProfile: (payload) =>
    request("/account/me/", { method: "PATCH", body: payload }),
};

export const storesApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== "",
      ),
    ).toString();
    return request(`/stores/${query ? `?${query}` : ""}`, { auth: false });
  },
  get: (slug) =>
    request(`/stores/${encodeURIComponent(slug)}/`, { auth: false }),
};

export const currencyApi = {
  list: () => request("/payments/currencies/", { auth: false }),
};

export const paymentsApi = {
  methods: () => request("/payments/methods/", { auth: false }),
  savedMethods: () => request("/payments/saved-methods/"),
  addSavedMethod: (payload) =>
    request("/payments/saved-methods/", { method: "POST", body: payload }),
  deleteSavedMethod: (id) =>
    request(`/payments/saved-methods/${id}/`, { method: "DELETE" }),
  setDefaultSavedMethod: (id) =>
    request(`/payments/saved-methods/${id}/default/`, { method: "POST" }),
  listOrders: () => request("/payments/orders/"),
  createOrder: (payload, idempotencyKey) =>
    request("/payments/orders/", {
      method: "POST",
      body: payload,
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
    }),
  createRazorpayOrder: (orderNumber) =>
    request(`/payments/orders/${encodeURIComponent(orderNumber)}/razorpay/`, {
      method: "POST",
    }),
  getOrder: (orderNumber) =>
    request(`/payments/orders/${encodeURIComponent(orderNumber)}/`),
  payOrder: (orderNumber, card) =>
    request(`/payments/orders/${encodeURIComponent(orderNumber)}/pay/`, {
      method: "POST",
      body: card,
    }),
  cancelOrder: (orderNumber) =>
    request(`/payments/orders/${encodeURIComponent(orderNumber)}/cancel/`, {
      method: "POST",
    }),
};
