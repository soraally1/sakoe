import Image from "next/image";
import Link from "next/link";
import qrImg from "@/image/QR.png";
import uangSakoeImg from "@/image/UangSakoe.webp";
import { BackButton } from "@/components/BackButton";

export function BayarMetodeClient() {
  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/bayar" />

      <div className="my-auto pb-16">
        <h1 className="text-[26px] leading-[1.15] font-extrabold tracking-tight text-[#0B43E6]">
          Pilih Metode
          <br />
          Pembayaran Kamu!
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <Link
            href="/bayar/id"
            className="relative flex min-h-[158px] flex-col overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5 transition hover:brightness-95 active:scale-[0.98]"
          >
            <h2 className="relative z-10 text-[13.5px] leading-snug font-bold text-[#FFEB1B]">
              Bayar dengan ID
            </h2>
            <div className="pointer-events-none absolute right-0 bottom-0 w-[84%] translate-x-[4.6%] translate-y-[0.5%] select-none">
              <Image
                src={uangSakoeImg}
                alt=""
                aria-hidden="true"
                preload
                fetchPriority="high"
                className="block h-auto w-full"
              />
            </div>
          </Link>

          <Link
            href="/bayar/qr"
            className="relative flex min-h-[158px] flex-col overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5 transition hover:brightness-95 active:scale-[0.98]"
          >
            <h2 className="relative z-10 text-[13.5px] leading-snug font-bold text-[#FFEB1B]">
              Bayar dengan
              <br />
              Scan QR
            </h2>
            <div className="pointer-events-none absolute bottom-0 left-0 w-[84%] -translate-x-[5%] translate-y-[1%] select-none">
              <Image
                src={qrImg}
                alt=""
                aria-hidden="true"
                loading="eager"
                className="block h-auto w-full"
              />
              <svg
                viewBox="0 0 28 28"
                aria-hidden="true"
                fill="none"
                className="absolute top-[33%] left-1/2 h-[38%] w-auto -translate-x-1/2 text-[#F58200]"
              >
                <rect
                  x="3.5"
                  y="3.5"
                  width="8.5"
                  height="8.5"
                  rx="2.2"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <rect
                  x="16"
                  y="3.5"
                  width="8.5"
                  height="8.5"
                  rx="2.2"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <rect
                  x="3.5"
                  y="16"
                  width="8.5"
                  height="8.5"
                  rx="2.2"
                  stroke="currentColor"
                  strokeWidth="2.6"
                />
                <rect
                  x="15.5"
                  y="15.5"
                  width="3.6"
                  height="3.6"
                  rx="0.9"
                  fill="currentColor"
                />
                <rect
                  x="21.4"
                  y="15.5"
                  width="3.6"
                  height="3.6"
                  rx="0.9"
                  fill="currentColor"
                />
                <rect
                  x="15.5"
                  y="21.4"
                  width="3.6"
                  height="3.6"
                  rx="0.9"
                  fill="currentColor"
                />
                <rect
                  x="21.4"
                  y="20.4"
                  width="3.6"
                  height="4.6"
                  rx="0.9"
                  fill="currentColor"
                />
              </svg>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
