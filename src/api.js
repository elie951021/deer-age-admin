import { clearAuth, getAuthHeader } from "./auth";

const API_HOST = (import.meta.env.API_HOST || "").replace(/\/$/, "");

export function apiRoute(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!API_HOST) {
    return normalized;
  }
  return `${API_HOST}${normalized}`;
}

export async function apiFetch(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const authHeader = getAuthHeader();
  if (authHeader) {
    headers.Authorization = authHeader;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  return response;
}

export async function login(username, password) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Login failed");
  }
  return data;
}

export function logout() {
  clearAuth();
}

export async function getMe() {
  const response = await apiFetch("/api/auth/me");
  if (!response.ok) {
    return { isLoggedIn: false };
  }
  return response.json();
}

export async function getPredictions(params) {
  const search = new URLSearchParams(params);
  const response = await apiFetch(`/api/predictions?${search.toString()}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to load predictions");
  }
  return data;
}

export async function createTrainCsv(ids) {
  const response = await apiFetch("/api/train/csv", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || "Failed to create train CSV");
  }
  return data;
}

export async function startTraining(options = {}) {
  const response = await apiFetch("/api/train", {
    method: "POST",
    body: JSON.stringify({
      epochs: 20,
      batch_size: 8,
      model: "resnet18",
      val_split: 0.15,
      lr: 0.00005,
      ...options,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || "Failed to start training");
  }
  return data;
}

export async function getTrainStatus() {
  const response = await apiFetch("/api/train/status");
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.detail || "Failed to load training status");
  }
  return data;
}

export function imageUrl(savedPath) {
  if (!savedPath) {
    return null;
  }
  if (savedPath.startsWith("http://") || savedPath.startsWith("https://")) {
    return savedPath;
  }

  if (API_HOST) {
    return apiRoute(savedPath.startsWith("/") ? savedPath : `/${savedPath}`);
  }

  const normalized = savedPath.replace(/\\/g, "/");
  const withoutPrefix = normalized.replace(/^\/?upload\//, "");
  return `/api/images/${withoutPrefix}`;
}
