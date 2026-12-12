import { getToken } from "@/lib/auth";
import { ApiError, apiFetch } from "@/lib/http";

export interface User {
  id: string;
  username: string;
  balance: number;
}

export interface TopUp {
  id: string;
  userId: string;
  username: string;
  amount: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  label: string;
  receiverId: string;
  amount: number;
  createdAt: string;
}

export type TopUpRange = "week" | "month" | "all";

const DAY = 24 * 3_600_000;
const PAGE_SIZE = 5;

const jakartaDate = (iso: string) =>
  new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () =>
      reject(new Error("Gagal membaca file bukti pembayaran."));
    reader.readAsDataURL(file);
  });
}

export async function lookupUser(query: string): Promise<User | null> {
  const token = getToken();
  try {
    const data = await apiFetch<{
      id: string;
      sakoe_number?: string;
      username: string;
    }>(`/api/users/lookup?q=${encodeURIComponent(query)}`, {
      method: "GET",
      token,
    });
    return {
      id: data.sakoe_number || data.id,
      username: data.username,
      balance: 0,
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function searchUserById(id: string): Promise<User | null> {
  const token = getToken();
  try {
    const data = await apiFetch<{
      id: string;
      sakoe_number?: string;
      username: string;
      balance: number;
    }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "GET",
      token,
    });
    return {
      id: data.sakoe_number || data.id,
      username: data.username,
      balance: data.balance,
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export interface TopUpInput {
  userId: string;
  amount: number;
  proof: File;
}

export interface TopUpResult {
  balanceBefore: number;
  balanceAfter: number;
}

export async function topUpUser(input: TopUpInput): Promise<TopUpResult> {
  const token = getToken();
  const proofUrl = await fileToDataUrl(input.proof);

  const data = await apiFetch<{
    balance_before: number;
    balance_after: number;
  }>(`/api/admin/users/${encodeURIComponent(input.userId)}/topup`, {
    method: "POST",
    token,
    body: {
      amount: input.amount,
      payment_method: "TRANSFER",
      proof_url: proofUrl,
    },
  });

  return {
    balanceBefore: data.balance_before,
    balanceAfter: data.balance_after,
  };
}

export async function getUserTransactions(
  userId: string
): Promise<Transaction[]> {
  const token = getToken();
  const data = await apiFetch<{
    transactions: Array<{
      id: string;
      type: string;
      receiver_id: string;
      receiver_sakoe_number?: string;
      amount: number;
      created_at: string;
    }>;
  }>(`/api/admin/users/${encodeURIComponent(userId)}/transactions`, {
    method: "GET",
    token,
  });

  return (data.transactions ?? []).map((t) => ({
    id: t.id,
    label:
      t.type === "QR_PAYMENT"
        ? "Pembayaran QR"
        : t.type === "SPLIT_BILL" || t.type === "SPLIT_PAYMENT"
          ? "Split Bill"
          : "Pembayaran",
    receiverId: t.receiver_sakoe_number || t.receiver_id,
    amount: t.amount,
    createdAt: t.created_at,
  }));
}

export interface TopUpHistoryParams {
  date?: string;
  range: TopUpRange;
  page: number;
}

export async function getTopUpHistory(
  params: TopUpHistoryParams
): Promise<{ items: TopUp[]; hasNext: boolean }> {
  const token = getToken();
  const data = await apiFetch<{
    topups: Array<{
      id: string;
      user_id: string;
      sakoe_number?: string;
      username: string;
      amount: number;
      created_at: string;
    }>;
  }>("/api/admin/topups", {
    method: "GET",
    token,
  });

  const allTopups: TopUp[] = (data.topups ?? []).map((t) => ({
    id: t.id,
    userId: t.sakoe_number || t.user_id,
    username: t.username,
    amount: t.amount,
    createdAt: t.created_at,
  }));

  const days =
    params.range === "week" ? 7 : params.range === "month" ? 30 : Infinity;
  const cutoff = Date.now() - days * DAY;

  const filtered = allTopups.filter((t) =>
    params.date
      ? jakartaDate(t.createdAt) === params.date
      : new Date(t.createdAt).getTime() >= cutoff
  );

  const start = params.page * PAGE_SIZE;
  return {
    items: filtered.slice(start, start + PAGE_SIZE),
    hasNext: filtered.length > start + PAGE_SIZE,
  };
}
