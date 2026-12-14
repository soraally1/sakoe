"use client";

import { getAuthToken } from "@/lib/qrApi";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "https://sakoe-backend.vercel.app";

export interface BackendUser {
  id: string;
  sakoe_number?: string;
  username: string;
  email: string;
  role: string;
  is_merchant: boolean;
  balance: number;
}

export interface AuthApiResponse {
  token: string;
  user: BackendUser;
}

export interface BackendPayment {
  id: string;
  sender_id: string;
  receiver_id: string;
  amount: number;
  type: string;
  note?: string;
  status: string;
  qr_id?: string;
  split_id?: string;
  created_at: string;
  direction?: "SENT" | "RECEIVED";
}

const ID_OR_NUMBER_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d+)$/i;

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
}

export function saveAuthSession(auth: AuthApiResponse): void {
  window.localStorage.setItem("sakoe_token", auth.token);
  window.localStorage.setItem("sakoe_user", JSON.stringify(auth.user));
  window.localStorage.setItem("sakoe_username", auth.user.username);
  window.localStorage.setItem(
    "sakoe_role",
    auth.user.role.toLowerCase() === "admin" ? "admin" : "user"
  );
  window.dispatchEvent(new Event("storage"));
}

export function getStoredUser(): BackendUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("sakoe_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BackendUser;
  } catch {
    return null;
  }
}

export async function registerAccount(input: {
  username: string;
  email: string;
  password: string;
  role?: "USER" | "MERCHANT";
  isMerchant?: boolean;
}): Promise<AuthApiResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: input.username.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: input.role ?? "USER",
      is_merchant: input.isMerchant ?? false,
    }),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Registrasi gagal."));
  }
  return (await res.json()) as AuthApiResponse;
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<AuthApiResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    }),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Email atau password salah."));
  }
  return (await res.json()) as AuthApiResponse;
}

export async function createDirectPayment(input: {
  receiver: string;
  amount: number;
  note?: string;
  idempotencyKey?: string;
}): Promise<{ payment: BackendPayment; sender_balance: number }> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk melakukan pembayaran.");
  }

  const trimmed = input.receiver.trim();
  const body: Record<string, unknown> = {
    amount: input.amount,
    note: input.note ?? "",
  };
  if (input.idempotencyKey) {
    body.idempotency_key = input.idempotencyKey;
  }

  if (ID_OR_NUMBER_REGEX.test(trimmed)) {
    body.receiver_id = trimmed;
  } else if (trimmed.includes("@")) {
    body.email = trimmed.toLowerCase();
  } else {
    body.receiver_username = trimmed;
  }

  const res = await fetch(`${API_BASE}/api/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Pembayaran gagal diproses."));
  }
  return (await res.json()) as {
    payment: BackendPayment;
    sender_balance: number;
  };
}

export async function fetchPaymentHistory(): Promise<BackendPayment[]> {
  const token = getAuthToken();
  if (!token) return [];

  const res = await fetch(`${API_BASE}/api/payments/history`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Gagal memuat riwayat."));
  }
  const data = (await res.json()) as { payments: BackendPayment[] };
  return data.payments ?? [];
}
