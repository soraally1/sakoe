import type { Metadata } from "next";
import { AuthGuard } from "@/components/AuthGuard";
import { MobileShell } from "@/components/MobileShell";
import { PengaturanClient } from "@/components/PengaturanClient";

export const metadata: Metadata = {
  title: "Pengaturan — Sakoe",
  description: "Pengaturan akun, ganti password, dan bantuan Sakoe.",
};

export default function PengaturanPage() {
  return (
    <AuthGuard>
      <MobileShell>
        <PengaturanClient />
      </MobileShell>
    </AuthGuard>
  );
}
