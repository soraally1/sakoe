import type { Metadata } from "next";
import { Suspense } from "react";
import { MobileShell } from "@/components/MobileShell";
import { SplitBillParticipantClient } from "@/components/SplitBillParticipantClient";

export const metadata: Metadata = {
  title: "Peserta Split Bill — Sakoe",
  description: "Konfirmasi nominal dan status pembayaran Split Bill kamu.",
};

export default function SplitBillParticipantPage() {
  return (
    <MobileShell>
      <Suspense fallback={null}>
        <SplitBillParticipantClient />
      </Suspense>
    </MobileShell>
  );
}
