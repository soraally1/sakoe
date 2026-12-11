import type { Metadata } from "next";
import { BayarQrClient } from "@/components/BayarQrClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Scan QR Pembayaran — Sakoe",
  description: "Pindai kode QR pembayaran Sakoe kamu.",
};

export default function BayarQrPage() {
  return (
    <MobileShell>
      <BayarQrClient />
    </MobileShell>
  );
}
