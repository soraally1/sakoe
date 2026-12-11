"use client";

import { useSyncExternalStore } from "react";

export interface UserTransaction {
  id: string;
  label: string;
  receiverId: string;
  receiverName: string;
  amount: number;
  createdAt: string;
}

export interface SplitFriend {
  id: string;
  username: string;
  amount: number;
}

export interface PaymentState {
  balance: number;
  transactions: UserTransaction[];
}

export interface ReceiverInfo {
  id: string;
  username: string;
  qrToken?: string;
  fixedAmount?: number | null;
}

const STORAGE_KEY = "sakoe_payment_state";
const SPLIT_DRAFT_KEY = "sakoe_split_draft";
const QR_RECEIVER_KEY = "sakoe_qr_receiver";
const STORE_EVENT = "sakoe-payment-store";

export const DEFAULT_RECEIVER: ReceiverInfo = {
  id: "",
  username: "",
};

export const DEFAULT_SPLIT_FRIENDS: SplitFriend[] = [];

const DEFAULT_STATE: PaymentState = {
  balance: 0,
  transactions: [],
};

let cachedRaw: string | null | undefined;
let cachedState: PaymentState = DEFAULT_STATE;

function subscribePaymentState(callback: () => void) {
  window.addEventListener(STORE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STORE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getPaymentSnapshot(): PaymentState {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;

  if (!raw) {
    cachedState = DEFAULT_STATE;
    return cachedState;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PaymentState>;
    if (
      typeof parsed.balance === "number" &&
      Array.isArray(parsed.transactions)
    ) {
      cachedState = {
        balance: parsed.balance,
        transactions: parsed.transactions,
      };
      return cachedState;
    }
  } catch {
    // Fallback to default state when stored JSON is malformed
  }

  cachedState = DEFAULT_STATE;
  return cachedState;
}

function getPaymentServerSnapshot(): PaymentState {
  return DEFAULT_STATE;
}

export function usePaymentState(): PaymentState {
  return useSyncExternalStore(
    subscribePaymentState,
    getPaymentSnapshot,
    getPaymentServerSnapshot
  );
}

export function syncBalance(balance: number): void {
  const current = getPaymentSnapshot();
  const next: PaymentState = {
    ...current,
    balance: Math.max(0, balance),
  };
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedState = next;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function recordPayment(input: {
  amount: number;
  receiverId: string;
  receiverName: string;
  label?: string;
  overrideBalance?: number;
}): PaymentState {
  const current = getPaymentSnapshot();
  const next: PaymentState = {
    balance:
      typeof input.overrideBalance === "number"
        ? Math.max(0, input.overrideBalance)
        : Math.max(0, current.balance - input.amount),
    transactions: [
      {
        id: crypto.randomUUID(),
        label: input.label ?? "Pembayaran",
        receiverId: input.receiverId,
        receiverName: input.receiverName,
        amount: input.amount,
        createdAt: new Date().toISOString(),
      },
      ...current.transactions,
    ],
  };

  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedState = next;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(STORE_EVENT));
  return next;
}

export function saveSplitBillDraft(friends: SplitFriend[]): void {
  const serialized = JSON.stringify(friends);
  cachedDraftRaw = serialized;
  cachedDraft = friends;
  window.sessionStorage.setItem(SPLIT_DRAFT_KEY, serialized);
  window.dispatchEvent(new Event(STORE_EVENT));
}

let cachedDraftRaw: string | null | undefined;
let cachedDraft: SplitFriend[] = DEFAULT_SPLIT_FRIENDS;

function getSplitDraftSnapshot(): SplitFriend[] {
  const raw = window.sessionStorage.getItem(SPLIT_DRAFT_KEY);
  if (raw === cachedDraftRaw) return cachedDraft;
  cachedDraftRaw = raw;

  if (!raw) {
    cachedDraft = DEFAULT_SPLIT_FRIENDS;
    return cachedDraft;
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedDraft = parsed as SplitFriend[];
      return cachedDraft;
    }
  } catch {
    // Fallback to default split friends
  }

  cachedDraft = DEFAULT_SPLIT_FRIENDS;
  return cachedDraft;
}

function getSplitDraftServerSnapshot(): SplitFriend[] {
  return DEFAULT_SPLIT_FRIENDS;
}

export function useSplitBillDraft(): SplitFriend[] {
  return useSyncExternalStore(
    subscribePaymentState,
    getSplitDraftSnapshot,
    getSplitDraftServerSnapshot
  );
}

export function clearSplitBillDraft(): void {
  cachedDraftRaw = null;
  cachedDraft = DEFAULT_SPLIT_FRIENDS;
  window.sessionStorage.removeItem(SPLIT_DRAFT_KEY);
  window.dispatchEvent(new Event(STORE_EVENT));
}

let cachedQrRaw: string | null | undefined;
let cachedQr: ReceiverInfo = DEFAULT_RECEIVER;

export function saveQrReceiver(receiver: ReceiverInfo): void {
  const serialized = JSON.stringify(receiver);
  cachedQrRaw = serialized;
  cachedQr = receiver;
  window.sessionStorage.setItem(QR_RECEIVER_KEY, serialized);
  window.dispatchEvent(new Event(STORE_EVENT));
}

function getQrSnapshot(): ReceiverInfo {
  const raw = window.sessionStorage.getItem(QR_RECEIVER_KEY);
  if (raw === cachedQrRaw) return cachedQr;
  cachedQrRaw = raw;

  if (!raw) {
    cachedQr = DEFAULT_RECEIVER;
    return cachedQr;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ReceiverInfo>;
    if (parsed.id && parsed.username) {
      cachedQr = {
        id: parsed.id,
        username: parsed.username,
        qrToken: parsed.qrToken,
        fixedAmount: parsed.fixedAmount ?? null,
      };
      return cachedQr;
    }
  } catch {
    // Fallback to default receiver
  }

  cachedQr = DEFAULT_RECEIVER;
  return cachedQr;
}

function getQrServerSnapshot(): ReceiverInfo {
  return DEFAULT_RECEIVER;
}

export function useQrReceiver(): ReceiverInfo {
  return useSyncExternalStore(
    subscribePaymentState,
    getQrSnapshot,
    getQrServerSnapshot
  );
}
