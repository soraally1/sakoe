import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const plusJakartaSans = localFont({
  src: [
    {
      path: "./fonts/PlusJakartaSans-Variable.woff2",
      weight: "400 800",
      style: "normal",
    },
    {
      path: "./fonts/PlusJakartaSans-Italic-Variable.woff2",
      weight: "400 800",
      style: "italic",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sakoe — Dompet Digital",
  description: "Kelola dan gunakan uang Sakoe kamu dengan baik.",
  icons: {
    icon: [{ url: "/sakoe-icon.png?v=2", type: "image/png" }],
    shortcut: "/sakoe-icon.png?v=2",
    apple: "/sakoe-icon.png?v=2",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F4F7FC] text-[#0B43E6] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
