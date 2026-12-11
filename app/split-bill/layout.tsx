import { AuthGuard } from "@/components/AuthGuard";

export default function SplitBillLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthGuard>{children}</AuthGuard>;
}
