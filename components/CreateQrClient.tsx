"use client";

import { useState } from "react";
import { BackButton } from "@/components/BackButton";
import { NominalInput } from "@/components/NominalInput";
import { formatRupiah } from "@/lib/format";
import { createQrCode, type CreateQrResponse } from "@/lib/qrApi";

export function CreateQrClient() {
  const [qrType, setQrType] = useState<"STATIC" | "DYNAMIC">("STATIC");
  const [amount, setAmount] = useState(15000);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<CreateQrResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creating) return;
    setErrorMsg("");
    setCopied(false);

    if (qrType === "DYNAMIC" && amount <= 0) {
      setErrorMsg("Masukkan nominal lebih dari Rp 0 untuk QR Dinamis.");
      return;
    }

    setCreating(true);
    try {
      const created = await createQrCode({
        type: qrType,
        amount: qrType === "DYNAMIC" ? amount : undefined,
      });
      setResult(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal membuat QR.");
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.payload);
      setCopied(true);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/bayar/qr" />

      <h1 className="mt-7 text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
        Buat QR
        <br />
        Pembayaran Kamu!
      </h1>

      <form onSubmit={handleGenerate} className="mt-6 flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-3">
          {(["STATIC", "DYNAMIC"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setQrType(mode);
                setErrorMsg("");
              }}
              className={`rounded-full border-2 px-4 py-2 text-[12px] font-bold transition cursor-pointer ${
                qrType === mode
                  ? "border-[#0B43E6] bg-[#0B43E6] text-[#FFEB1B]"
                  : "border-[#0B43E6] bg-white text-[#0B43E6] hover:bg-[#EEF3FF]"
              }`}
            >
              {mode === "STATIC" ? "QR Statis" : "QR Dinamis"}
            </button>
          ))}
        </div>

        {qrType === "DYNAMIC" && (
          <NominalInput
            id="create-qr-nominal"
            value={amount}
            onChange={(val) => {
              setErrorMsg("");
              setAmount(val);
            }}
            className="mt-2"
          />
        )}

        {errorMsg && (
          <p role="alert" className="text-[12px] font-semibold text-[#DC2626]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={creating}
          className="self-end rounded-full border-2 border-[#0B43E6] px-6 py-1.5 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] disabled:opacity-50 cursor-pointer"
        >
          {creating ? "Membuat..." : "Buat QR"}
        </button>
      </form>

      {result && (
        <section className="mt-7 flex flex-col items-center rounded-[16px] border-2 border-[#0B43E6] p-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(result.payload)}`}
            alt="QR Code Pembayaran Sakoe"
            width={220}
            height={220}
            className="h-[220px] w-[220px] rounded-[12px]"
          />
          <p className="mt-3 text-[13px] font-extrabold text-[#0B43E6]">
            {result.qr.type === "DYNAMIC" && result.qr.amount
              ? formatRupiah(result.qr.amount)
              : "Nominal bebas (QR Statis)"}
          </p>
          <p className="mt-1 break-all text-[10px] text-[#64748B]">
            {result.payload}
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 rounded-full border-2 border-[#0B43E6] px-4 py-1 text-[11px] font-bold text-[#0B43E6] hover:bg-[#EEF3FF] cursor-pointer"
          >
            {copied ? "Tersalin!" : "Salin Payload QR"}
          </button>
        </section>
      )}
    </main>
  );
}
