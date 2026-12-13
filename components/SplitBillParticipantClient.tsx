"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { getSessionUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { syncBalance } from "@/lib/paymentStore";
import {
  fetchSplitBillDetail,
  paySplitShare,
  respondSplitInvite,
  type SplitBillDetail,
} from "@/lib/splitBillApi";

type FlowStep = "loading" | "input" | "waiting" | "failed" | "receipt";

export function SplitBillParticipantClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const splitId = searchParams.get("split_id") || "";
  const currentUser = getSessionUser();

  const [detail, setDetail] = useState<SplitBillDetail | null>(null);
  const [step, setStep] = useState<FlowStep>("loading");
  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!splitId) {
      router.replace("/");
      return;
    }

    let cancelled = false;
    fetchSplitBillDetail(splitId).then((sb) => {
      if (cancelled) return;
      if (!sb) {
        router.replace("/");
        return;
      }
      setDetail(sb);
      const mine = sb.participants.find((p) => p.user_id === currentUser?.id);
      setAmount(mine?.amount ?? 0);

      if (sb.status === "CANCELLED") {
        router.replace("/");
        return;
      }
      if (sb.status === "COMPLETED" || mine?.pay_status === "PAID") {
        setStep("receipt");
      } else if (mine?.pay_status === "FAILED") {
        setStep("failed");
      } else if (mine?.invite_status === "ACCEPTED") {
        setStep("waiting");
      } else {
        setStep("input");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [splitId, currentUser?.id, router]);

  // Poll status while waiting for host payment or host decision
  useEffect(() => {
    if (!splitId || (step !== "waiting" && step !== "failed")) return;

    const timer = setInterval(async () => {
      const sb = await fetchSplitBillDetail(splitId);
      if (!sb) return;
      setDetail(sb);

      if (sb.status === "CANCELLED") {
        router.replace("/");
        return;
      }

      const mine = sb.participants.find((p) => p.user_id === currentUser?.id);
      if (sb.status === "COMPLETED" || mine?.pay_status === "PAID") {
        setStep("receipt");
      } else if (mine?.pay_status === "FAILED") {
        setStep("failed");
      } else {
        setStep("waiting");
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [splitId, step, currentUser?.id, router]);

  const handleConfirmNominal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!detail || submitting) return;
    setErrorMsg("");

    if (amount <= 0) {
      setErrorMsg("Masukkan nominal lebih dari Rp 0.");
      return;
    }
    if (amount > detail.total_amount) {
      setErrorMsg(
        `Nominal tidak boleh melebihi total (${formatRupiah(detail.total_amount)}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      await respondSplitInvite(detail.split_id, "ACCEPTED", amount);
      setStep("waiting");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengirim nominal."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    if (!detail || submitting) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await paySplitShare(detail.split_id);
      syncBalance(res.sender_balance);
      setStep("receipt");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Pembayaran bagianmu gagal."
      );
      setStep("failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/" />

      {step === "loading" && (
        <p className="mt-16 text-center text-[13px] text-[#64748B]">
          Memuat detail Split Bill...
        </p>
      )}

      {step === "input" && detail && (
        <form
          onSubmit={handleConfirmNominal}
          className="mt-7 flex flex-1 flex-col"
        >
          <h1 className="text-[24px] leading-[1.15] font-extrabold tracking-tight text-[#0B43E6]">
            Masukan Nominal
            <br />
            Bagian Kamu!
          </h1>
          <p className="mt-2 text-[12.5px] font-medium text-[#475569]">
            Total tagihan Split Bill:{" "}
            <span className="font-bold text-[#0B43E6]">
              {formatRupiah(detail.total_amount)}
            </span>
          </p>

          <NominalInput
            id="participant-nominal"
            value={amount}
            onChange={(val) => {
              setErrorMsg("");
              setAmount(val);
            }}
            className="mt-8"
          />

          {errorMsg && (
            <p
              role="alert"
              className="mt-2 text-right text-[12px] font-semibold text-[#DC2626]"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 self-end rounded-full bg-[#0B43E6] px-6 py-2 text-[13px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Mengirim..." : "Konfirmasi Nominal"}
          </button>
        </form>
      )}

      {step === "waiting" && detail && (
        <div className="mt-12 flex flex-1 flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF3FF] text-[26px] text-[#0B43E6]">
            ⏳
          </div>
          <h1 className="mt-5 text-[22px] font-extrabold text-[#0B43E6]">
            Menunggu Host Melakukan Pembayaran
          </h1>
          <p className="mt-2 text-[13px] text-[#475569]">
            Nominal bagian kamu:{" "}
            <span className="font-bold text-[#0B43E6]">
              {formatRupiah(amount)}
            </span>
          </p>

          {errorMsg && (
            <p
              role="alert"
              className="mt-3 text-[12px] font-semibold text-[#DC2626]"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handlePayNow}
            className="mt-8 h-11 w-full rounded-full bg-[#0B43E6] text-[13.5px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Memproses..." : "Bayar Bagianku Sekarang"}
          </button>
        </div>
      )}

      {step === "failed" && (
        <div className="mt-12 flex flex-1 flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FEE2E2] text-[26px] text-[#DC2626]">
            !
          </div>
          <h1 className="mt-5 text-[21px] font-extrabold text-[#DC2626]">
            Pembayaran Belum Berhasil
          </h1>
          <p className="mt-2 text-[13px] text-[#475569]">
            Menunggu keputusan host untuk mengulang atau membatalkan pembayaran.
          </p>
          {errorMsg && (
            <p className="mt-2 text-[12px] font-semibold text-[#DC2626]">
              {errorMsg}
            </p>
          )}
          <button
            type="button"
            onClick={() => router.replace("/")}
            className="mt-8 h-11 w-full rounded-full border-2 border-[#0B43E6] text-[13px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] cursor-pointer"
          >
            Kembali ke Dashboard
          </button>
        </div>
      )}

      {step === "receipt" && detail && (
        <div className="mt-10 flex flex-1 flex-col">
          <div className="rounded-[16px] border-2 border-[#0B43E6] bg-white p-5 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#16A34A]">
              Pembayaran Berhasil
            </p>
            <h1 className="mt-1 text-[20px] font-extrabold text-[#0B43E6]">
              Nota Bukti Split Bill
            </h1>
            <div className="mt-4 space-y-2.5 border-t border-[#E4ECFF] pt-4 text-[13px] text-[#0B2265]">
              <div className="flex justify-between">
                <span className="text-[#475569]">ID Split Bill</span>
                <span className="font-mono text-[11px] font-bold">
                  {detail.split_id.slice(0, 8)}...
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Nominal Dibayar</span>
                <span className="font-extrabold text-[#0B43E6]">
                  {formatRupiah(amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Total Tagihan</span>
                <span className="font-bold">
                  {formatRupiah(detail.total_amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Status</span>
                <span className="font-extrabold text-[#16A34A]">BERHASIL</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.replace("/")}
            className="mt-8 h-11 w-full rounded-full bg-[#0B43E6] text-[14px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] cursor-pointer"
          >
            Pindah ke Dashboard
          </button>
        </div>
      )}
    </main>
  );
}
