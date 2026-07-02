const STORAGE_KEY = "deer-admin-auth";

export function saveAuth(username, password) {
  sessionStorage.setItem(STORAGE_KEY, btoa(`${username}:${password}`));
}

export function clearAuth() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function isLoggedIn() {
  return Boolean(sessionStorage.getItem(STORAGE_KEY));
}

export function getUsername() {
  const encoded = sessionStorage.getItem(STORAGE_KEY);
  if (!encoded) {
    return null;
  }

  try {
    const decoded = atob(encoded);
    const colon = decoded.indexOf(":");
    return colon === -1 ? null : decoded.slice(0, colon);
  } catch {
    return null;
  }
}

export function getAuthHeader() {
  const encoded = sessionStorage.getItem(STORAGE_KEY);
  if (!encoded) {
    return null;
  }

  return `Basic ${encoded}`;
}
