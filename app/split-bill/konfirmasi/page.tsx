import type { Metadata } from "next";
import { MobileShell } from "@/components/MobileShell";
import { SplitBillConfirmClient } from "@/components/SplitBillConfirmClient";

export const metadata: Metadata = {
  title: "Konfirmasi Split Bill — Sakoe",
  description: "Tentukan ID penerima dan konfirmasi Split Bill kamu.",
};

export default function SplitBillConfirmPage() {
  return (
    <MobileShell>
      <SplitBillConfirmClient />
    </MobileShell>
  );
}
