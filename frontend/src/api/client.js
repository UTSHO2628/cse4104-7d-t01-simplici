import axios from "axios";

// Base URL of the SimpliCI REST API, set in frontend/.env
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

const TOKEN_KEY = "simplici.token";

// The JWT is kept in localStorage so that the session survives a page reload.
export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage blocked: the session lasts until the tab is closed */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

// Every API error is turned into this shape, matching the backend error format { error: { code, message, details } }.
export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details || [];
  }
}

export function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (axios.isCancel(err)) return new ApiError({ status: 0, code: "CANCELLED", message: "The request was cancelled" });
  if (!err.response) {
    return new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Cannot reach the server. Check your connection and try again." });
  }
  const body = err.response.data?.error;
  return new ApiError({
    status: err.response.status,
    code: body?.code || `HTTP_${err.response.status}`,
    message: body?.message || "Something went wrong. Please try again.",
    details: body?.details,
  });
}

export const api = axios.create({ baseURL: API_BASE_URL, timeout: 60000 });

// Attach the token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The AuthProvider registers a handler that logs the user out when the token is rejected.
let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

api.interceptors.response.use(
  (response) => response,
  (err) => {
    const apiError = toApiError(err);
    const sessionEnded =
      (apiError.status === 401 && tokenStore.get()) || (apiError.status === 403 && apiError.code === "ACCOUNT_DEACTIVATED");
    if (sessionEnded && unauthorizedHandler) unauthorizedHandler(apiError);
    return Promise.reject(apiError);
  },
);
