export const AUTH_TOKEN_KEY = "auth_token";
export const AUTH_USER_KEY = "user";

export function getToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || "";
}

export function setAuth({ token, user }) {
  if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
  if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function roleHome(role) {
  if (role === "professor") return "/prof/dashboard";
  if (role === "gestor" || role === "admin") return "/desempenho";
  return "/Alunodiscip";
}

