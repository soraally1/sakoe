import type { Metadata } from "next";
import { BayarBerhasilClient } from "@/components/BayarBerhasilClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Pembayaran Berhasil — Sakoe",
  description: "Pembayaran Sakoe kamu berhasil diproses.",
};

export default function BayarBerhasilPage() {
  return (
    <MobileShell>
      <BayarBerhasilClient />
    </MobileShell>
  );
}
