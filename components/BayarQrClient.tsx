"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { ReceiverBadge } from "@/components/ReceiverBadge";
import { lookupUser } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { extractQrToken, getAuthToken, resolveQrToken } from "@/lib/qrApi";
import { saveQrReceiver, type ReceiverInfo } from "@/lib/paymentStore";

interface BarcodeDetection {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement) => Promise<BarcodeDetection[]>;
}

type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorInstance;

interface ScannedResult {
  receiver: ReceiverInfo;
  kind: "USER" | "SPLIT_BILL";
}

async function parseQrPayload(rawValue: string): Promise<ScannedResult | null> {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const qrToken = extractQrToken(trimmed);
  if (qrToken && getAuthToken()) {
    try {
      const resolved = await resolveQrToken(qrToken);
      const isSplit =
        resolved.type === "SPLIT_BILL" ||
        (resolved.type as string) === "SPLIT";
      return {
        receiver: {
          id: resolved.owner_id,
          username: resolved.owner_username || "Penerima",
          qrToken: resolved.token,
          fixedAmount: resolved.amount ?? null,
        },
        kind: isSplit ? "SPLIT_BILL" : "USER",
      };
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(trimmed) as {
      id?: string;
      username?: string;
      type?: string;
    };
    if (parsed.id && parsed.username) {
      return {
        receiver: { id: String(parsed.id), username: String(parsed.username) },
        kind: parsed.type === "SPLIT_BILL" ? "SPLIT_BILL" : "USER",
      };
    }
  } catch {
    // Plain text / Sakoe ID payload
  }

  if (/^([0-9a-f-]{36}|\d{6,20})$/i.test(trimmed)) {
    try {
      const found = await lookupUser(trimmed);
      if (found) {
        return {
          receiver: { id: found.id, username: found.username },
          kind: "USER",
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function BayarQrClient() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pausedRef = useRef(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [invalidPopup, setInvalidPopup] = useState(false);
  const [scanned, setScanned] = useState<ScannedResult | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return;
    }

    let cancelled = false;
    let scanTimer: ReturnType<typeof setInterval> | null = null;
    let detecting = false;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((mediaStream) => {
        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = mediaStream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = mediaStream;
        setCameraReady(true);

        const Detector = (
          window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
        ).BarcodeDetector;
        if (!Detector) return;

        try {
          const detector = new Detector({ formats: ["qr_code"] });
          scanTimer = setInterval(async () => {
            if (
              cancelled ||
              detecting ||
              pausedRef.current ||
              video.readyState < 2
            ) {
              return;
            }
            detecting = true;
            try {
              const codes = await detector.detect(video);
              const raw = codes[0]?.rawValue;
              if (raw && !cancelled && !pausedRef.current) {
                pausedRef.current = true;
                const result = await parseQrPayload(raw);
                if (cancelled) return;
                if (!result) {
                  setInvalidPopup(true);
                } else {
                  setScanned(result);
                }
              }
            } catch {
              // Ignore transient frame detection errors
            } finally {
              detecting = false;
            }
          }, 400);
        } catch {
          // BarcodeDetector qr_code format unsupported; manual capture button remains active
        }
      })
      .catch(() => {
        // Fallback cleanly to static scanner frame when camera is unavailable
      });

    return () => {
      cancelled = true;
      if (scanTimer) clearInterval(scanTimer);
      stopCamera();
    };
  }, [stopCamera]);

  const handleCapture = async () => {
    const video = videoRef.current;
    const Detector = (
      window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
    ).BarcodeDetector;

    if (video && Detector && video.readyState >= 2) {
      try {
        const detector = new Detector({ formats: ["qr_code"] });
        const codes = await detector.detect(video);
        const raw = codes[0]?.rawValue;
        if (raw) {
          pausedRef.current = true;
          const result = await parseQrPayload(raw);
          if (result) {
            setScanned(result);
            return;
          }
        }
      } catch {
        // Fall through to invalid popup
      }
    }

    pausedRef.current = true;
    setInvalidPopup(true);
  };

  const handleRetryScan = () => {
    setInvalidPopup(false);
    setScanned(null);
    pausedRef.current = false;
  };

  const handleProceedPayment = () => {
    if (!scanned) return;
    stopCamera();
    saveQrReceiver(scanned.receiver);
    if (scanned.kind === "SPLIT_BILL") {
      router.push("/split-bill");
    } else {
      router.push("/bayar/nominal");
    }
  };

  return (
    <main className="relative flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <div className="flex items-center justify-between">
        <BackButton fallbackHref="/" />
        <Link
          href="/bayar/qr/buat"
          className="rounded-full border-2 border-[#0B43E6] px-4 py-1 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF]"
        >
          Buat QR
        </Link>
      </div>

      <h1 className="mt-7 text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
        Scan QR
        <br />
        Pembayaran Kamu!
      </h1>

      <div className="relative mx-auto mt-8 flex-1 min-h-[380px] max-h-[440px] w-full max-w-[320px] overflow-hidden rounded-[16px]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
            cameraReady ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* 4 royal blue viewfinder corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 h-9 w-9 rounded-tl-[16px] border-t-[4px] border-l-[4px] border-[#0B43E6]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 z-10 h-9 w-9 rounded-tr-[16px] border-t-[4px] border-r-[4px] border-[#0B43E6]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 z-10 h-9 w-9 rounded-bl-[16px] border-b-[4px] border-l-[4px] border-[#0B43E6]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 z-10 h-9 w-9 rounded-br-[16px] border-b-[4px] border-r-[4px] border-[#0B43E6]"
        />
      </div>

      <div className="mt-8 flex justify-center pb-2">
        <button
          type="button"
          onClick={handleCapture}
          aria-label="Pindai QR sekarang"
          className="flex h-12 w-12 items-center justify-center rounded-full border-[5px] border-[#0B43E6] bg-white transition hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="h-4 w-4 rounded-full bg-[#0B43E6]" />
        </button>
      </div>

      {/* Pop-up: QR tidak valid, coba lagi */}
      {invalidPopup && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6"
        >
          <div className="w-full max-w-[320px] rounded-[20px] border-2 border-[#0B43E6] bg-white p-5 text-center shadow-xl">
            <p className="text-[16px] font-extrabold text-[#DC2626]">
              QR tidak valid, coba lagi
            </p>
            <p className="mt-1.5 text-[12.5px] text-[#475569]">
              Pastikan kode QR Sakoe terlihat jelas di dalam kotak kamera.
            </p>
            <button
              type="button"
              onClick={handleRetryScan}
              className="mt-4 h-10 w-full rounded-full bg-[#0B43E6] text-[13px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {/* Pop-up: Output ID User + Username tujuan -> Sesuai & lanjut ke pembayaran? */}
      {scanned && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6"
        >
          <div className="w-full max-w-[330px] rounded-[20px] border-2 border-[#0B43E6] bg-white p-5 shadow-xl">
            <p className="text-[12px] font-bold uppercase tracking-wide text-[#0B43E6]">
              {scanned.kind === "SPLIT_BILL"
                ? "QR Split Bill Terdeteksi"
                : "QR Pembayaran Terdeteksi"}
            </p>
            <div className="mt-3">
              <ReceiverBadge
                username={scanned.receiver.username}
                id={scanned.receiver.id}
              />
            </div>
            {typeof scanned.receiver.fixedAmount === "number" &&
              scanned.receiver.fixedAmount > 0 && (
                <p className="mt-3 rounded-[10px] bg-[#EEF3FF] px-3 py-2 text-[13px] font-extrabold text-[#0B43E6]">
                  Nominal: {formatRupiah(scanned.receiver.fixedAmount)}
                </p>
              )}
            <p className="mt-4 text-[13px] font-semibold text-[#0B2265]">
              Sesuai &amp; lanjut ke pembayaran?
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={handleRetryScan}
                className="h-10 flex-1 rounded-full border-2 border-[#0B43E6] bg-white text-[12.5px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] cursor-pointer"
              >
                Scan Ulang
              </button>
              <button
                type="button"
                onClick={handleProceedPayment}
                className="h-10 flex-1 rounded-full bg-[#0B43E6] text-[12.5px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] cursor-pointer"
              >
                Lanjut
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
