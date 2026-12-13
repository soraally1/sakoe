"use client";

import { getAuthToken } from "@/lib/qrApi";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "https://sakoe-backend.vercel.app";

export interface SplitBillParticipantInput {
  user_id?: string;
  username?: string;
  email?: string;
  amount: number;
}

export interface CreateSplitBillResponse {
  split_bill: {
    split_id: string;
    host_id: string;
    receiver_id: string;
    total_amount: number;
    status: string;
    created_at: string;
  };
  host_balance: number;
}

const ID_OR_NUMBER_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d+)$/i;

export interface SplitBillInvite {
  participant_id: string;
  split_id: string;
  host_id: string;
  host_username: string;
  receiver_id: string;
  receiver_username: string;
  amount: number;
  total_amount: number;
  invite_status: "PENDING" | "ACCEPTED" | "DECLINED";
  pay_status: "UNPAID" | "PAID" | "FAILED";
  created_at: string;
}

export async function fetchPendingSplitInvites(): Promise<SplitBillInvite[]> {
  const token = getAuthToken();
  if (!token) return [];

  const res = await fetch(`${API_BASE}/api/split-bills/invites`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { invites?: SplitBillInvite[] };
  return data.invites ?? [];
}

export interface SplitBillDetail {
  split_id: string;
  host_id: string;
  receiver_id: string;
  total_amount: number;
  status: string;
  confirmed_at?: string | null;
  created_at: string;
  participants: Array<{
    participant_id: string;
    user_id: string;
    username: string;
    invite_status: "PENDING" | "ACCEPTED" | "DECLINED";
    amount: number;
    pay_status: "UNPAID" | "PAID" | "FAILED";
    transaction_id?: string;
  }>;
}

export async function fetchSplitBillDetail(
  splitId: string
): Promise<SplitBillDetail | null> {
  const token = getAuthToken();
  if (!token) return null;

  const res = await fetch(
    `${API_BASE}/api/split-bills/${encodeURIComponent(splitId)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { split_bill?: SplitBillDetail };
  return data.split_bill ?? null;
}

export async function respondSplitInvite(
  splitId: string,
  inviteStatus: "ACCEPTED" | "DECLINED",
  amount?: number
): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new Error("Silakan login terlebih dahulu.");

  const body: Record<string, unknown> = { invite_status: inviteStatus };
  if (typeof amount === "number" && amount > 0) {
    body.amount = amount;
  }

  const res = await fetch(
    `${API_BASE}/api/split-bills/${encodeURIComponent(splitId)}/respond`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    let message = "Gagal merespons undangan Split Bill.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }
}

export async function paySplitShare(splitId: string): Promise<{
  sender_balance: number;
}> {
  const token = getAuthToken();
  if (!token) throw new Error("Silakan login terlebih dahulu.");

  const res = await fetch(
    `${API_BASE}/api/split-bills/${encodeURIComponent(splitId)}/pay`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ idempotency_key: crypto.randomUUID() }),
    }
  );
  if (!res.ok) {
    let message = "Gagal membayar bagian Split Bill.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }
  return (await res.json()) as { sender_balance: number };
}

export async function createSplitBill(input: {
  receiverId: string;
  receiverUsername: string;
  totalAmount?: number;
  participants: Array<{ id: string; username: string; amount: number }>;
  confirmNow?: boolean;
  note?: string;
}): Promise<CreateSplitBillResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk Split Bill.");
  }

  const body: Record<string, unknown> = {
    confirm_now: input.confirmNow ?? false,
    note: input.note ?? "",
    participants: input.participants.map((p): SplitBillParticipantInput =>
      ID_OR_NUMBER_REGEX.test(p.id)
        ? { user_id: p.id, amount: p.amount }
        : { username: p.username, amount: p.amount }
    ),
  };
  if (typeof input.totalAmount === "number" && input.totalAmount > 0) {
    body.total_amount = input.totalAmount;
  }

  if (ID_OR_NUMBER_REGEX.test(input.receiverId)) {
    body.receiver_id = input.receiverId;
  } else {
    body.receiver_username = input.receiverUsername;
  }

  const res = await fetch(`${API_BASE}/api/split-bills`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = "Gagal memproses Split Bill.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await res.json()) as CreateSplitBillResponse;
}
