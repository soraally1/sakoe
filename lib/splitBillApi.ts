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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createSplitBill(input: {
  receiverId: string;
  receiverUsername: string;
  participants: Array<{ id: string; username: string; amount: number }>;
  confirmNow?: boolean;
  note?: string;
}): Promise<CreateSplitBillResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Silakan login terlebih dahulu untuk Split Bill.");
  }

  const body: Record<string, unknown> = {
    confirm_now: input.confirmNow ?? true,
    note: input.note ?? "",
    participants: input.participants.map((p): SplitBillParticipantInput =>
      UUID_REGEX.test(p.id)
        ? { user_id: p.id, amount: p.amount }
        : { username: p.username, amount: p.amount }
    ),
  };

  if (UUID_REGEX.test(input.receiverId)) {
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
