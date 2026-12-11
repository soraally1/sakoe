"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import avatarUserImg from "@/image/AvatarUser.png";
import bayarImg from "@/image/Bayar.webp";
import cekRiwayatImg from "@/image/CekRiwayat.webp";
import { AdminTopUpHistory } from "@/components/AdminTopUpHistory";
import { AdminTransactionHistory } from "@/components/AdminTransactionHistory";
import { AdminTopUpForm } from "@/components/AdminTopUpForm";
import { NotchedInput } from "@/components/NotchedInput";
import { SakoeLogo } from "@/components/SakoeLogo";
import { searchUserById, type User } from "@/lib/api";
import { getSessionUser, getToken } from "@/lib/auth";

type View = "topup" | "transaksi" | "riwayat-topup";
type SearchStatus = "idle" | "loading" | "found" | "notfound" | "error";

export function AdminDashboardClient() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [view, setView] = useState<View>("topup");
  const [userId, setUserId] = useState("");
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [searchError, setSearchError] = useState("");
  const requestId = useRef(0);
  const [step, setStep] = useState<"cari" | "nominal">("cari");

  useEffect(() => {
    const token = getToken();
    const user = getSessionUser();
    if (!token || !user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace("/");
      return;
    }
    setAdminUsername(user.username);
    setAuthorized(true);
  }, [router]);

  if (!authorized) {
    return null;
  }

  if (view === "topup" && step === "nominal" && foundUser) {
    return (
      <AdminTopUpForm
        user={foundUser}
        onBack={() => setStep("cari")}
        onFinish={() => {
          setUserId("");
          setFoundUser(null);
          setStatus("idle");
          setStep("cari");
        }}
      />
    );
  }

  if (view === "transaksi") {
    return <AdminTransactionHistory onBack={() => setView("topup")} />;
  }

  if (view === "riwayat-topup") {
    return <AdminTopUpHistory onBack={() => setView("topup")} />;
  }

  const handleIdChange = async (value: string) => {
    setUserId(value);
    const id = value.trim();
    const current = ++requestId.current;

    if (!id) {
      setFoundUser(null);
      setStatus("idle");
      setSearchError("");
      return;
    }

    setStatus("loading");
    setSearchError("");
    try {
      const user = await searchUserById(id);
      if (current !== requestId.current) return;
      setFoundUser(user);
      setStatus(user ? "found" : "notfound");
    } catch (err) {
      if (current !== requestId.current) return;
      setFoundUser(null);
      setStatus("error");
      setSearchError(
        err instanceof Error ? err.message : "Gagal mencari pengguna."
      );
    }
  };

  return (
    <>
      <header className="px-6 sm:px-7 pt-6 pb-2">
        <SakoeLogo size="sm" />
      </header>

      <main className="flex-1 flex flex-col px-6 sm:px-7">
        <h1 className="pt-8 pb-6 text-[22px] leading-tight font-medium tracking-tight text-[#0B43E6]">
          Selamat Pagi,{" "}
          <span className="font-extrabold italic">{adminUsername}</span>
        </h1>

        <div className="grid grid-cols-2 gap-4">
          <div className="relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5">
            <h2 className="relative z-10 text-[13.5px] leading-snug font-semibold text-[#FFEB1B]">
              Cek Riwayat
              <br />
              Transaksi User
            </h2>
            <div className="pointer-events-none absolute bottom-0 left-0 w-[55%] -translate-x-[6.8%] select-none">
              <Image src={cekRiwayatImg} alt="" aria-hidden="true" className="block h-auto w-full" />
            </div>
            <button
              type="button"
              onClick={() => setView("transaksi")}
              className="absolute right-2 bottom-2 z-10 rounded-[6px] bg-[#FFEB1B] px-2.5 py-1 text-[9.5px] leading-none font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98] cursor-pointer"
            >
              Cek Riwayat!
            </button>
          </div>

          <div className="relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5">
            <h2 className="relative z-10 text-[13.5px] leading-snug font-semibold text-[#FFEB1B]">
              Cek Riwayat
              <br />
              Top Up User
            </h2>
            <div className="pointer-events-none absolute right-0 bottom-0 w-[52%] translate-x-[7.3%] select-none">
              <Image src={bayarImg} alt="" aria-hidden="true" className="block h-auto w-full" />
            </div>
            <button
              type="button"
              onClick={() => setView("riwayat-topup")}
              className="absolute bottom-2 left-2 z-10 rounded-[6px] bg-[#FFEB1B] px-2 py-1 text-[9px] leading-none font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98] cursor-pointer"
            >
              Bayar Sekarang!
            </button>
          </div>
        </div>

        {view === "topup" ? (
          <section className="mt-8 pb-8">
            <h2 className="text-[22px] leading-tight font-extrabold text-[#0B43E6]">
              Top Up
              <br />
              Uang Sakoe Kamu!
            </h2>

            <div className="mt-6">
              <NotchedInput
                id="admin-user-id"
                name="userId"
                label="Id Pengguna"
                autoComplete="off"
                value={userId}
                onChange={(e) => handleIdChange(e.target.value)}
              />
            </div>

            <div className="mt-4">
              {status === "idle" && (
                <div className="mt-10 text-center">
                  <p className="text-[20px] font-semibold italic text-[#94A3B8]">
                    Input Id Pengguna
                  </p>
                  <p className="text-[12px] italic text-[#94A3B8]">
                    Untuk Melakukan Top Up
                  </p>
                </div>
              )}

              {status === "loading" && (
                <p className="mt-6 text-center text-[13px] text-[#64748B]">Mencari pengguna...</p>
              )}

              {status === "notfound" && (
                <p className="mt-6 text-center text-[13px] font-semibold text-[#DC2626]">
                  Id pengguna tidak ditemukan.
                </p>
              )}

              {status === "error" && (
                <p className="mt-6 text-center text-[13px] font-semibold text-[#DC2626]">
                  {searchError}
                </p>
              )}

              {status === "found" && foundUser && (
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-3">
                    <Image src={avatarUserImg} alt="" className="h-10 w-10 rounded-full object-cover" />
                    <div>
                      <p className="text-[13px] font-extrabold text-[#0B43E6]">
                        #{foundUser.username}
                      </p>
                      <p className="text-[10px] text-[#475569]">Id: {foundUser.id}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("nominal")}
                    className="rounded-full border-2 border-[#0B43E6] px-3 py-0.5 text-[11px] font-bold text-[#0B43E6] hover:bg-[#EEF3FF] cursor-pointer"
                  >
                    Konfirmasi
                  </button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="mt-8 pb-8">
            <button
              type="button"
              onClick={() => setView("topup")}
              aria-label="Kembali ke Top Up"
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0B43E6] text-[#0B43E6] hover:bg-[#EEF3FF] cursor-pointer"
            >
              ←
            </button>
            <h2 className="mt-4 text-[20px] font-extrabold text-[#0B43E6]">
              {view === "transaksi"
                ? "Cek Riwayat Transaksi Pengguna"
                : "Cek Riwayat Top Up Pengguna"}
            </h2>
            <p className="mt-2 text-[13px] text-[#64748B]">(layar ini dikerjakan berikutnya)</p>
          </section>
        )}
      </main>
    </>
  );
}