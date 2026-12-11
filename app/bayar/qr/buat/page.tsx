import type { Metadata } from "next";
import { CreateQrClient } from "@/components/CreateQrClient";
import { MobileShell } from "@/components/MobileShell";

export const metadata: Metadata = {
  title: "Buat QR Pembayaran — Sakoe",
  description: "Buat kode QR statis atau dinamis untuk menerima pembayaran Sakoe.",
};

export default function CreateQrPage() {
  return (
    <MobileShell>
      <CreateQrClient />
    </MobileShell>
  );
}
