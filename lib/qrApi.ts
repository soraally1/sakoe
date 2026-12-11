"use client";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "https://sakoe-backend.vercel.app";

export interface QrCodeRecord {
  qr_id: string;
  token: string;
  owner_id: string;
  owner_username?: string;
  type: "STATIC" | "DYNAMIC" | "SPLIT_BILL";
  amount?: number | null;
  status: "ACTIVE" | "USED" | "EXPIRED" | "REVOKED";
  expires_at?: string | null;
  created_at: string;
}

export interface CreateQrResponse {
  qr: QrCodeRecord;
  payload: string;
}

export interface PayQrResponse {
  payment: {
    id: string;
    sender_id: string;
    receiver_id: string;
    amount: number;
    type: string;
    note?: string;
    status: string;
    qr_id?: string;
    created_at: string;
  };
  qr_id?: string;
  sender_balance: number;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("sakoe_token")?.trim() || null;
}

export function extractQrToken(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith("sakoe:qr:")) {
    const token = trimmed.slice("sakoe:qr:".length).trim();
    return token.length > 0 ? token : null;
  }
  if (/^[a-f0-9]{64}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return null;
}

async function parseJsonError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
}

export async function createQrCode(input: {
  type: "STATIC" | "DYNAMIC";
  amount?: number;
  expiresInSeconds?: number;
}): Promise<CreateQrResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk membuat kode QR.");
  }

  const body: Record<string, unknown> = { type: input.type };
  if (input.type === "DYNAMIC" && input.amount && input.amount > 0) {
    body.amount = input.amount;
  }
  if (input.expiresInSeconds && input.expiresInSeconds > 0) {
    body.expires_in_seconds = input.expiresInSeconds;
  }

  const res = await fetch(`${API_BASE}/api/qr`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(await parseJsonError(res, "Gagal membuat QR code."));
  }
  return (await res.json()) as CreateQrResponse;
}

export async function resolveQrToken(qrToken: string): Promise<QrCodeRecord> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk memindai QR server.");
  }

  const res = await fetch(
    `${API_BASE}/api/qr/${encodeURIComponent(qrToken)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    throw new Error(await parseJsonError(res, "QR code tidak valid."));
  }
  const data = (await res.json()) as { qr: QrCodeRecord };
  return data.qr;
}

export async function payWithQrToken(
  qrToken: string,
  input: { amount: number; note?: string; idempotencyKey?: string }
): Promise<PayQrResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk membayar via QR.");
  }

  const res = await fetch(
    `${API_BASE}/api/qr/${encodeURIComponent(qrToken)}/pay`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        amount: input.amount,
        note: input.note ?? "",
        idempotency_key: input.idempotencyKey ?? "",
      }),
    }
  );

  if (!res.ok) {
    throw new Error(await parseJsonError(res, "Pembayaran QR gagal."));
  }
  return (await res.json()) as PayQrResponse;
}
