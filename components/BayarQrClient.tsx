"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { searchUserById } from "@/lib/api";
import { extractQrToken, getAuthToken, resolveQrToken } from "@/lib/qrApi";
import {
  DEFAULT_RECEIVER,
  saveQrReceiver,
  type ReceiverInfo,
} from "@/lib/paymentStore";

interface BarcodeDetection {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement) => Promise<BarcodeDetection[]>;
}

type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorInstance;

async function parseQrReceiver(rawValue: string): Promise<ReceiverInfo> {
  const trimmed = rawValue.trim();
  if (!trimmed) return DEFAULT_RECEIVER;

  const qrToken = extractQrToken(trimmed);
  if (qrToken) {
    if (getAuthToken()) {
      try {
        const resolved = await resolveQrToken(qrToken);
        return {
          id: resolved.owner_id,
          username: resolved.owner_username || DEFAULT_RECEIVER.username,
          qrToken: resolved.token,
          fixedAmount: resolved.amount ?? null,
        };
      } catch {
        // Keep token attached so /bayar/nominal can still attempt or report cleanly
      }
    }
    return {
      ...DEFAULT_RECEIVER,
      qrToken,
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as Partial<ReceiverInfo>;
    if (parsed.id && parsed.username) {
      return { id: String(parsed.id), username: String(parsed.username) };
    }
  } catch {
    // Plain text / numeric ID QR payload
  }

  if (/^\d+$/.test(trimmed)) {
    const found = await searchUserById(trimmed);
    if (found) {
      return { id: found.id, username: found.username };
    }
    return { id: trimmed, username: DEFAULT_RECEIVER.username };
  }

  return DEFAULT_RECEIVER;
}

export function BayarQrClient() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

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
            if (cancelled || detecting || video.readyState < 2) return;
            detecting = true;
            try {
              const codes = await detector.detect(video);
              const raw = codes[0]?.rawValue;
              if (raw && !cancelled) {
                cancelled = true;
                if (scanTimer) clearInterval(scanTimer);
                const receiver = await parseQrReceiver(raw);
                streamRef.current?.getTracks().forEach((t) => t.stop());
                saveQrReceiver(receiver);
                router.push("/bayar/nominal");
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
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [router]);

  const handleCapture = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    saveQrReceiver(DEFAULT_RECEIVER);
    router.push("/bayar/nominal");
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/" />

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
    </main>
  );
}
