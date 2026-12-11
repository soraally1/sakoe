"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { NotchedInput } from "@/components/NotchedInput";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { searchUserById } from "@/lib/api";
import { formatRupiah, formatShortRupiah } from "@/lib/format";
import {
  clearSplitBillDraft,
  DEFAULT_RECEIVER,
  recordPayment,
  usePaymentState,
  useSplitBillDraft,
  type ReceiverInfo,
} from "@/lib/paymentStore";

export function SplitBillConfirmClient() {
  const router = useRouter();
  const { balance } = usePaymentState();
  const friends = useSplitBillDraft();
  const defaultTotal = friends.reduce((sum, f) => sum + f.amount, 0);

  const [receiverIdInput, setReceiverIdInput] = useState("");
  const [receiver, setReceiver] = useState<ReceiverInfo | null>(
    DEFAULT_RECEIVER
  );
  const [lookupStatus, setLookupStatus] = useState<
    "default" | "loading" | "found" | "notfound"
  >("default");
  const [customTotal, setCustomTotal] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const requestId = useRef(0);

  const totalAmount = customTotal ?? defaultTotal;

  const handleIdChange = async (value: string) => {
    setReceiverIdInput(value);
    setErrorMsg("");
    const trimmed = value.trim();
    const current = ++requestId.current;

    if (!trimmed) {
      setReceiver(DEFAULT_RECEIVER);
      setLookupStatus("default");
      return;
    }

    setLookupStatus("loading");
    const found = await searchUserById(trimmed);
    if (current !== requestId.current) return;

    if (found) {
      setReceiver({ id: found.id, username: found.username });
      setLookupStatus("found");
    } else {
      setReceiver(null);
      setLookupStatus("notfound");
    }
  };

  const handleConfirm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    if (!receiver || lookupStatus === "notfound") {
      setErrorMsg("Id Pembayaran tidak ditemukan.");
      return;
    }
    if (totalAmount <= 0) {
      setErrorMsg("Masukkan nominal pembayaran lebih dari Rp 0.");
      return;
    }
    if (totalAmount > balance) {
      setErrorMsg(`Saldo tidak mencukupi (tersedia ${formatRupiah(balance)}).`);
      return;
    }

    recordPayment({
      amount: totalAmount,
      receiverId: receiver.id,
      receiverName: receiver.username,
      label: "SplitBill",
    });
    clearSplitBillDraft();
    router.push("/bayar/berhasil");
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/split-bill" />

      <form onSubmit={handleConfirm} className="mt-7 flex flex-1 flex-col">
        <h1 className="text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
          Tentukan ID
          <br />
          Pembayaran Kamu!
        </h1>

        <div className="mt-5">
          <NotchedInput
            id="split-receiver-id"
            name="receiverId"
            label="Id Pembayaran"
            inputMode="numeric"
            autoComplete="off"
            value={receiverIdInput}
            onChange={(e) => handleIdChange(e.target.value)}
          />
        </div>

        <div className="mt-6 min-h-[48px]">
          {lookupStatus === "loading" && (
            <p className="text-[12px] text-[#64748B]">Mencari penerima...</p>
          )}
          {lookupStatus === "notfound" && (
            <p className="text-[12.5px] font-semibold text-[#DC2626]">
              Id pembayaran tidak ditemukan.
            </p>
          )}
          {receiver && lookupStatus !== "loading" && (
            <ReceiverBadge username={receiver.username} id={receiver.id} />
          )}
        </div>

        <NominalInput
          id="split-total-nominal"
          value={totalAmount}
          onChange={(val) => {
            setErrorMsg("");
            setCustomTotal(val);
          }}
          className="mt-5"
        />

        {errorMsg && (
          <p role="alert" className="mt-2 text-right text-[12px] font-semibold text-[#DC2626]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          className="mt-5 self-end rounded-full border-2 border-[#0B43E6] px-6 py-1 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] active:scale-[0.98] cursor-pointer"
        >
          Konfirm
        </button>

        <section className="mt-6">
          <h2 className="text-[20px] font-extrabold tracking-tight text-[#0B43E6]">
            Teman SplitBill
          </h2>

          <ul className="mt-4 flex flex-col gap-4">
            {friends.map((friend) => (
              <li
                key={friend.id}
                className="flex items-center justify-between gap-3 px-1"
              >
                <ReceiverBadge username={friend.username} id={friend.id} />
                <span className="text-[20px] font-extrabold tracking-tight text-[#0B43E6]">
                  {formatShortRupiah(friend.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </form>
    </main>
  );
}
