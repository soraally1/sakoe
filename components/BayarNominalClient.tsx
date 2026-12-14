"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { formatRupiah } from "@/lib/format";
import {
  recordPayment,
  saveQrReceiver,
  usePaymentState,
  useQrReceiver,
} from "@/lib/paymentStore";
import { getAuthToken, payWithQrToken, resolveQrToken } from "@/lib/qrApi";

export function BayarNominalClient() {
  const router = useRouter();
  const { balance } = usePaymentState();
  const receiver = useQrReceiver();
  const [customAmount, setCustomAmount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!receiver.qrToken || receiver.fixedAmount || !getAuthToken()) return;
    let cancelled = false;
    resolveQrToken(receiver.qrToken)
      .then((resolved) => {
        if (cancelled) return;
        if (typeof resolved.amount === "number" && resolved.amount > 0) {
          saveQrReceiver({
            ...receiver,
            id: resolved.owner_id,
            username: resolved.owner_username || receiver.username,
            fixedAmount: resolved.amount,
          });
        }
      })
      .catch(() => {
        // Ignore if static QR or network issue
      });
    return () => {
      cancelled = true;
    };
  }, [receiver]);

  const isDynamicQr =
    typeof receiver.fixedAmount === "number" && receiver.fixedAmount > 0;
  const amount = isDynamicQr
    ? receiver.fixedAmount!
    : (customAmount ?? 0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    setErrorMsg("");

    if (amount <= 0) {
      setErrorMsg("Masukkan nominal pembayaran lebih dari Rp 0.");
      return;
    }

    if (receiver.qrToken && getAuthToken()) {
      submittingRef.current = true;
      setSubmitting(true);
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }
      try {
        const res = await payWithQrToken(receiver.qrToken, {
          amount,
          idempotencyKey: idempotencyKeyRef.current,
        });
        recordPayment({
          amount: res.payment.amount,
          receiverId: res.payment.receiver_id,
          receiverName: receiver.username,
          label: "Pembayaran QR",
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
          err instanceof Error ? err.message : "Pembayaran QR gagal."
        );
        return;
      }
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
      <BackButton fallbackHref="/bayar/qr" />

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col">
        <ReceiverBadge
          username={receiver.username}
          id={receiver.id}
          className="px-2"
        />

        <h1 className="mt-10 text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
          Masukan Nominal
          <br />
          Pembayaran Kamu!
        </h1>

        <NominalInput
          id="bayar-qr-nominal"
          value={amount}
          readOnly={isDynamicQr}
          onChange={(val) => {
            if (isDynamicQr) return;
            setErrorMsg("");
            setCustomAmount(val);
          }}
          className="mt-10"
        />
        {isDynamicQr && (
          <p className="mt-2 text-right text-[11.5px] font-semibold text-[#475569]">
            Nominal otomatis dari QR Dinamis
          </p>
        )}

        {errorMsg && (
          <p role="alert" className="mt-3 text-right text-[12px] font-semibold text-[#DC2626]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 self-end rounded-full border-2 border-[#0B43E6] px-6 py-1 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] disabled:opacity-50 active:scale-[0.98] cursor-pointer"
        >
          {submitting ? "Memproses..." : "Bayar"}
        </button>
      </form>
    </main>
  );
}
