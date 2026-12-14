"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import uangSakoeImg from "@/image/UangSakoe.webp";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { NotchedInput } from "@/components/NotchedInput";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { lookupUser } from "@/lib/api";
import { createDirectPayment } from "@/lib/backendApi";
import { formatRupiah } from "@/lib/format";
import {
  DEFAULT_RECEIVER,
  recordPayment,
  usePaymentState,
  type ReceiverInfo,
} from "@/lib/paymentStore";
import { getAuthToken } from "@/lib/qrApi";

export function BayarDenganIdClient() {
  const router = useRouter();
  const { balance } = usePaymentState();
  const [receiverIdInput, setReceiverIdInput] = useState("");
  const [receiver, setReceiver] = useState<ReceiverInfo | null>(
    DEFAULT_RECEIVER
  );
  const [lookupStatus, setLookupStatus] = useState<
    "default" | "loading" | "found" | "notfound"
  >("default");
  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const requestId = useRef(0);
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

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
    try {
      const found = await lookupUser(trimmed);
      if (current !== requestId.current) return;

      if (found) {
        setReceiver({ id: found.id, username: found.username });
        setLookupStatus("found");
      } else {
        setReceiver(null);
        setLookupStatus("notfound");
      }
    } catch {
      if (current !== requestId.current) return;
      setReceiver(null);
      setLookupStatus("notfound");
    }
  };

  const handlePay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    setErrorMsg("");

    if (amount <= 0) {
      setErrorMsg("Masukkan nominal pembayaran lebih dari Rp 0.");
      return;
    }

    const rawReceiver = receiverIdInput.trim();
    if (getAuthToken()) {
      if (!rawReceiver) {
        setErrorMsg("Masukkan ID, username, atau email penerima.");
        return;
      }
      submittingRef.current = true;
      setSubmitting(true);
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
      try {
        const res = await createDirectPayment({
          receiver: rawReceiver,
          amount,
          idempotencyKey: idempotencyKeyRef.current,
        });
        recordPayment({
          amount: res.payment.amount,
          receiverId: res.payment.receiver_id,
          receiverName: receiver?.username || rawReceiver,
          label: "Pembayaran",
          overrideBalance: res.sender_balance,
        });
        idempotencyKeyRef.current = null;
        router.push("/bayar/berhasil");
        return;
      } catch (err) {
        idempotencyKeyRef.current = null;
        submittingRef.current = false;
        setSubmitting(false);
        setErrorMsg(
          err instanceof Error ? err.message : "Pembayaran gagal diproses."
        );
        return;
      }
    }

    if (!receiver || lookupStatus === "notfound") {
      setErrorMsg("Id Pembayaran tidak ditemukan.");
      return;
    }
    if (amount > balance) {
      setErrorMsg(`Saldo tidak mencukupi (tersedia ${formatRupiah(balance)}).`);
      return;
    }

    recordPayment({
      amount,
      receiverId: receiver.id,
      receiverName: receiver.username,
      label: "Pembayaran",
    });
    router.push("/bayar/berhasil");
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/bayar/metode" />

      <form onSubmit={handlePay} className="mt-7 flex flex-1 flex-col">
        <h1 className="text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
          Tentukan ID
          <br />
          Pembayaran Kamu!
        </h1>

        <div className="mt-6">
          <NotchedInput
            id="bayar-receiver-id"
            name="receiverId"
            label="Id Pembayaran"
            autoComplete="off"
            value={receiverIdInput}
            onChange={(e) => handleIdChange(e.target.value)}
          />
        </div>

        <div className="mt-7 min-h-[48px]">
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
          id="bayar-id-nominal"
          value={amount}
          onChange={(val) => {
            setErrorMsg("");
            setAmount(val);
          }}
          className="mt-6"
        />

        <div className="relative mt-10 flex min-h-[144px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] p-5">
          <h2 className="relative z-10 max-w-[65%] text-[21px] leading-[1.15] font-extrabold text-[#FFEB1B]">
            Pastikan Nominal
            <br />
            Sesuai yaa!
          </h2>
          <button
            type="submit"
            disabled={submitting}
            className="relative z-10 mt-4 self-start rounded-[7px] bg-[#FFEB1B] px-3.5 py-1.5 text-[12px] font-bold text-[#0B43E6] transition hover:brightness-95 disabled:opacity-60 active:scale-[0.98] cursor-pointer"
          >
            {submitting ? "Memproses..." : "Bayar Sekarang!"}
          </button>
          <div className="pointer-events-none absolute right-0 bottom-0 w-[43%] max-w-[164px] translate-x-[4.6%] translate-y-[0.5%] select-none">
            <Image
              src={uangSakoeImg}
              alt=""
              aria-hidden="true"
              preload
              fetchPriority="high"
              className="block h-auto w-full"
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-3 text-[12px] font-semibold text-[#DC2626]">
            {errorMsg}
          </p>
        )}
      </form>
    </main>
  );
}
