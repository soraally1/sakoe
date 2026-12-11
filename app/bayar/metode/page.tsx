import type { Metadata } from "next";
import { BayarMetodeClient } from "@/components/BayarMetodeClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Pilih Metode Pembayaran — Sakoe",
  description: "Pilih metode pembayaran menggunakan ID atau Scan QR.",
};

export default function BayarMetodePage() {
  return (
    <MobileShell>
      <BayarMetodeClient />
    </MobileShell>
  );
}
