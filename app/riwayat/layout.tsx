import { AuthGuard } from "@/components/AuthGuard";

export default function RiwayatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthGuard>{children}</AuthGuard>;
}
