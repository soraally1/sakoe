import { apiFetch } from "@/lib/http";
import { syncBalance } from "@/lib/paymentStore";

export type Role = "USER" | "MERCHANT" | "ADMIN";

export interface SessionUser {
  id: string;
  sakoe_number?: string;
  username: string;
  email: string;
  role: Role;
  is_merchant: boolean;
  balance: number;
}

export interface Session {
  token: string;
  user: SessionUser;
}

const TOKEN_KEY = "sakoe_token";
const USER_KEY = "sakoe_user";

export function login(email: string, password: string): Promise<Session> {
  return apiFetch<Session>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function register(input: {
  username: string;
  email: string;
  password: string;
}): Promise<Session> {
  return apiFetch<Session>("/api/auth/register", {
    method: "POST",
    body: { ...input, role: "USER", is_merchant: false },
  });
}

export function saveSession(session: Session): void {
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  window.localStorage.setItem("sakoe_username", session.user.username);
  window.localStorage.setItem(
    "sakoe_role",
    session.user.role === "ADMIN" ? "admin" : "user"
  );
  syncBalance(session.user.balance);
  window.dispatchEvent(new Event("storage"));
}

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isJwtExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem("sakoe_username");
  window.localStorage.removeItem("sakoe_role");
}

export async function refreshCurrentUser(): Promise<SessionUser | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await apiFetch<{ user: SessionUser }>("/api/auth/me", {
      method: "GET",
      token,
    });
    if (res?.user) {
      window.localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      window.localStorage.setItem("sakoe_username", res.user.username);
      syncBalance(res.user.balance);
      window.dispatchEvent(new Event("storage"));
      return res.user;
    }
  } catch {
    // Ignore transient network errors
  }
  return null;
}