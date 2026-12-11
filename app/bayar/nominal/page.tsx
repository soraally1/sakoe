import type { Metadata } from "next";
import { BayarNominalClient } from "@/components/BayarNominalClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Masukan Nominal Pembayaran — Sakoe",
  description: "Masukkan nominal pembayaran Sakoe kamu.",
};

export default function BayarNominalPage() {
  return (
    <MobileShell>
      <BayarNominalClient />
    </MobileShell>
  );
}
