import type { Metadata } from "next";
import { BayarAskingClient } from "@/components/BayarAskingClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Pembayaran — Sakoe",
  description: "Pilih bayar sendiri atau split bill bersama teman.",
};

export default function BayarPage() {
  return (
    <MobileShell>
      <BayarAskingClient />
    </MobileShell>
  );
}
