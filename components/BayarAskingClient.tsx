import Image from "next/image";
import Link from "next/link";
import bayarSendiriImg from "@/image/bayarsendiri.png";
import maskotTanyaImg from "@/image/MaskotTanya.png";
import splitBillImg from "@/image/splitbillimage.png";
import { BackButton } from "@/components/BackButton";

export function BayarAskingClient() {
  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-10">
      <BackButton fallbackHref="/" />

      <div className="mt-12 flex flex-col items-center">
        <h1 className="text-center text-[25px] sm:text-[27px] leading-[1.18] font-extrabold tracking-tight text-[#0B43E6]">
          Apakah Ada Teman
          <br />
          Yang Ingin Split Bill?
        </h1>

        <Image
          src={maskotTanyaImg}
          alt="Maskot Sakoe bertanya"
          preload
          fetchPriority="high"
          className="mt-5 mx-auto w-[68%] max-w-[260px] h-auto select-none"
        />

        <div className="mt-7 grid w-full grid-cols-2 gap-4">
          <Link
            href="/bayar/metode"
            className="relative flex aspect-[180/170] flex-col overflow-hidden rounded-[12px] bg-[#0B43E6] transition hover:brightness-95 active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-[31%] w-[74%] rounded-tr-[12px] bg-[#FFCA18]"
            />
            <h2 className="relative z-10 px-3.5 pt-3 text-[20px] leading-[1.06] font-extrabold text-[#FFEB1B]">
              Bayar
              <br />
              Sendiri
            </h2>
            <Image
              src={bayarSendiriImg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 -left-[4%] z-10 h-auto w-[84%] translate-y-[11%] select-none"
            />
          </Link>

          <Link
            href="/split-bill"
            className="relative flex aspect-[180/170] flex-col overflow-hidden rounded-[12px] bg-[#0B43E6] transition hover:brightness-95 active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-[31%] w-[74%] rounded-tl-[12px] bg-[#FFCA18]"
            />
            <h2 className="relative z-10 pt-2.5 text-center text-[20px] leading-[1.06] font-extrabold text-[#FFEB1B]">
              Split Bill
            </h2>
            <Image
              src={splitBillImg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1/2 z-10 h-auto w-[85%] -translate-x-1/2 select-none"
            />
          </Link>
        </div>
      </div>
    </main>
  );
}
