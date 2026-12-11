"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { formatRupiah } from "@/lib/format";
import {
  recordPayment,
  usePaymentState,
  useQrReceiver,
} from "@/lib/paymentStore";
import { getAuthToken, payWithQrToken } from "@/lib/qrApi";

export function BayarNominalClient() {
  const router = useRouter();
  const { balance } = usePaymentState();
  const receiver = useQrReceiver();
  const [customAmount, setCustomAmount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const amount = customAmount ?? receiver.fixedAmount ?? 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");

    if (amount <= 0) {
      setErrorMsg("Masukkan nominal pembayaran lebih dari Rp 0.");
      return;
    }

    if (receiver.qrToken && getAuthToken()) {
      setSubmitting(true);
      try {
        const res = await payWithQrToken(receiver.qrToken, {
          amount,
          idempotencyKey: crypto.randomUUID(),
        });
        recordPayment({
          amount: res.payment.amount,
          receiverId: res.payment.receiver_id,
          receiverName: receiver.username,
          label: "Pembayaran QR",
          overrideBalance: res.sender_balance,
        });
        router.push("/bayar/berhasil");
        return;
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Pembayaran QR gagal."
        );
        return;
      } finally {
        setSubmitting(false);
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
          onChange={(val) => {
            setErrorMsg("");
            setCustomAmount(val);
          }}
          className="mt-10"
        />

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
