import Image from "next/image";
import Link from "next/link";
import maskotBerhasilImg from "@/image/MaskotBerhasil.png";

export function BayarBerhasilClient() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 sm:px-7 py-10">
      <div className="w-[78%] max-w-[330px]">
        <h1 className="text-[28px] leading-[1.1] font-extrabold text-[#0B43E6]">
          Pembayaran
          <span className="block pl-20">Berhasil</span>
        </h1>
        <Image
          src={maskotBerhasilImg}
          alt="Maskot Sakoe merayakan pembayaran berhasil"
          preload
          fetchPriority="high"
          className="mt-2 h-auto w-full select-none"
        />
      </div>

      <Link
        href="/"
        className="mt-6 rounded-full border-2 border-[#0B43E6] px-5 py-1.5 text-[12px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] active:scale-[0.98]"
      >
        Kembali Ke Dashboard
      </Link>
    </main>
  );
}
