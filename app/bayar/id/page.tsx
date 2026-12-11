import type { Metadata } from "next";
import { BayarDenganIdClient } from "@/components/BayarDenganIdClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Bayar dengan ID — Sakoe",
  description: "Tentukan ID penerima dan nominal pembayaran Sakoe kamu.",
};

export default function BayarDenganIdPage() {
  return (
    <MobileShell>
      <BayarDenganIdClient />
    </MobileShell>
  );
}
