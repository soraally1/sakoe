import type { Metadata } from "next";
import { MobileShell } from "@/components/MobileShell";
import { SplitBillInviteClient } from "@/components/SplitBillInviteClient";

export const metadata: Metadata = {
  title: "Invite Teman Split Bill — Sakoe",
  description: "Undang teman untuk berbagi pembayaran di Sakoe.",
};

export default function SplitBillPage() {
  return (
    <MobileShell>
      <SplitBillInviteClient />
    </MobileShell>
  );
}
