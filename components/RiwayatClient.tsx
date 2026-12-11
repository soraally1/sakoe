"use client";

import { useSyncExternalStore } from "react";
import { BackButton } from "@/components/BackButton";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { formatRupiah } from "@/lib/format";
import { usePaymentState } from "@/lib/paymentStore";

function subscribeUsername(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getUsernameSnapshot() {
  return window.localStorage.getItem("sakoe_username")?.trim() || "Pengguna";
}

function getUsernameServerSnapshot() {
  return "Pengguna";
}

export function RiwayatClient() {
  const username = useSyncExternalStore(
    subscribeUsername,
    getUsernameSnapshot,
    getUsernameServerSnapshot
  );
  const { transactions } = usePaymentState();

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/" />

      <h1 className="mt-8 text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
        Cek Riwayat
        <br />
        Pembayaran Kamu
      </h1>

      <ReceiverBadge username={username} id="230124021" className="mt-5" />

      {transactions.length === 0 ? (
        <p className="mt-10 text-center text-[13px] italic text-[#94A3B8]">
          Belum ada riwayat pembayaran.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {transactions.map((tx) => (
            <li
              key={tx.id}
              className="flex items-center justify-between rounded-full border-2 border-[#0B43E6] px-5 py-2.5"
            >
              <div>
                <p className="text-[12.5px] leading-tight font-extrabold text-[#0B43E6]">
                  #{tx.label}
                </p>
                <p className="text-[9.5px] leading-tight font-medium text-[#0B43E6]/85">
                  receive id: {tx.receiverId}
                </p>
              </div>
              <span className="text-[14px] font-extrabold text-[#0B43E6]">
                {formatRupiah(tx.amount).replace(" ", "")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
