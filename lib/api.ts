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

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

const MOCK_TRANSACTIONS: Record<string, Transaction[]> = {
  "2301974021": [
    { id: "t1", label: "Pembayaran", receiverId: "3022914341", amount: 12000, createdAt: ago(2 * HOUR) },
    { id: "t2", label: "Pembayaran", receiverId: "3022914342", amount: 8000, createdAt: ago(1 * DAY) },
    { id: "t3", label: "Pembayaran", receiverId: "3022914343", amount: 27000, createdAt: ago(3 * DAY) },
  ],
};

const MOCK_TOPUPS: TopUp[] = [
  { id: "p1", userId: "2301974021", username: "Pengguna", amount: 17000, createdAt: ago(1 * HOUR) },
  { id: "p2", userId: "2301974022", username: "Teman1", amount: 50000, createdAt: ago(5 * HOUR) },
  { id: "p3", userId: "2301974021", username: "Pengguna", amount: 20000, createdAt: ago(26 * HOUR) },
  { id: "p4", userId: "2301974022", username: "Teman1", amount: 100000, createdAt: ago(3 * DAY) },
  { id: "p5", userId: "2301974021", username: "Pengguna", amount: 15000, createdAt: ago(6 * DAY) },
  { id: "p6", userId: "2301974022", username: "Teman1", amount: 30000, createdAt: ago(10 * DAY) },
  { id: "p7", userId: "2301974021", username: "Pengguna", amount: 25000, createdAt: ago(40 * DAY) },
];

const PAGE_SIZE = 5;

const jakartaDate = (iso: string) =>
  new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Gagal membaca file bukti pembayaran."));
    reader.readAsDataURL(file);
  });
}

export async function searchUserById(id: string): Promise<User | null> {
  const token = getToken();
  try {
    const data = await apiFetch<{
      id: string;
      username: string;
      balance: number;
    }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: "GET",
      token,
    });
    return {
      id: data.id,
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

export async function getUserTransactions(userId: string): Promise<Transaction[]> {
  await delay();
  return MOCK_TRANSACTIONS[userId] ?? [];
}

export interface TopUpHistoryParams {
  date?: string;
  range: TopUpRange;
  page: number;
}

export async function getTopUpHistory(
  params: TopUpHistoryParams
): Promise<{ items: TopUp[]; hasNext: boolean }> {
  await delay();
  const days = params.range === "week" ? 7 : params.range === "month" ? 30 : Infinity;
  const cutoff = Date.now() - days * DAY;

  const filtered = MOCK_TOPUPS.filter((t) =>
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