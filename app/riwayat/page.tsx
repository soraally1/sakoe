import type { Metadata } from "next";
import { MobileShell } from "@/components/MobileShell";
import { RiwayatClient } from "@/components/RiwayatClient";

export const metadata: Metadata = {
  title: "Riwayat Pembayaran — Sakoe",
  description: "Cek riwayat pembayaran akun Sakoe kamu.",
};

export default function RiwayatPage() {
  return (
    <MobileShell>
      <RiwayatClient />
    </MobileShell>
  );
}
