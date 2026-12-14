"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import bayarImg from "@/image/Bayar.webp";
import cekRiwayatImg from "@/image/CekRiwayat.webp";
import splitBillImg from "@/image/splitbill.webp";
import uangSakoeImg from "@/image/UangSakoe.webp";
import { SakoeLogo } from "@/components/SakoeLogo";
import { getSessionUser, getToken, refreshCurrentUser } from "@/lib/auth";
import { formatRupiahDot } from "@/lib/format";
import { syncBalance, usePaymentState } from "@/lib/paymentStore";
import {
  fetchPendingSplitInvites,
  paySplitShare,
  respondSplitInvite,
  type SplitBillInvite,
} from "@/lib/splitBillApi";

const AUTH_LOADING = "__loading__";

function subscribeAuth(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getTokenSnapshot(): string | null {
  return getToken();
}

function getTokenServerSnapshot(): string | null {
  return AUTH_LOADING;
}

function getUsernameSnapshot() {
  return (
    getSessionUser()?.username?.trim() ||
    window.localStorage.getItem("sakoe_username")?.trim() ||
    ""
  );
}

function getUsernameServerSnapshot() {
  return "";
}

function getUserIdSnapshot() {
  const user = getSessionUser();
  return user?.sakoe_number?.trim() || user?.id?.trim() || "";
}

function getUserIdServerSnapshot() {
  return "";
}

function getIsMerchantSnapshot() {
  const user = getSessionUser();
  return Boolean(user?.is_merchant || user?.role === "MERCHANT");
}

function getIsMerchantServerSnapshot() {
  return false;
}

export function DashboardClient() {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribeAuth,
    getTokenSnapshot,
    getTokenServerSnapshot
  );
  const username = useSyncExternalStore(
    subscribeAuth,
    getUsernameSnapshot,
    getUsernameServerSnapshot
  );
  const userId = useSyncExternalStore(
    subscribeAuth,
    getUserIdSnapshot,
    getUserIdServerSnapshot
  );
  const isMerchant = useSyncExternalStore(
    subscribeAuth,
    getIsMerchantSnapshot,
    getIsMerchantServerSnapshot
  );
  const { balance } = usePaymentState();
  const [adminOpen, setAdminOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [invites, setInvites] = useState<SplitBillInvite[]>([]);
  const [busySplitId, setBusySplitId] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!token || token === AUTH_LOADING) return;
    let cancelled = false;

    const syncNow = () => {
      if (document.visibilityState === "hidden") return;
      void refreshCurrentUser();
      fetchPendingSplitInvites()
        .then((list) => {
          if (!cancelled) setInvites(list);
        })
        .catch(() => {
          // Ignore transient network errors
        });
    };

    syncNow();
    const timer = setInterval(syncNow, 5000);
    window.addEventListener("focus", syncNow);
    document.addEventListener("visibilitychange", syncNow);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", syncNow);
      document.removeEventListener("visibilitychange", syncNow);
    };
  }, [token]);

  const handleRespondInvite = async (
    splitId: string,
    status: "ACCEPTED" | "DECLINED"
  ) => {
    setInviteError("");
    setBusySplitId(splitId);
    try {
      await respondSplitInvite(splitId, status);
      if (status === "DECLINED") {
        setInvites((prev) => prev.filter((item) => item.split_id !== splitId));
      } else {
        setInvites((prev) =>
          prev.map((item) =>
            item.split_id === splitId
              ? { ...item, invite_status: "ACCEPTED" }
              : item
          )
        );
      }
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : "Gagal memproses undangan."
      );
    } finally {
      setBusySplitId(null);
    }
  };

  const handlePayInvite = async (splitId: string) => {
    setInviteError("");
    setBusySplitId(splitId);
    try {
      const res = await paySplitShare(splitId);
      syncBalance(res.sender_balance);
      setInvites((prev) => prev.filter((item) => item.split_id !== splitId));
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : "Gagal membayar bagian Split Bill."
      );
    } finally {
      setBusySplitId(null);
    }
  };

  const handleCopyId = async () => {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard errors on unsupported contexts
    }
  };

  useEffect(() => {
    if (token === null) {
      router.replace("/login");
    }
  }, [token, router]);

  if (!token || token === AUTH_LOADING) {
    return null;
  }

  const openAdminModal = () => {
    setAdminOpen(true);
    dialogRef.current?.showModal();
  };

  const closeAdminModal = () => {
    dialogRef.current?.close();
    setAdminOpen(false);
  };

  return (
    <>
      <header className="flex items-center justify-between px-6 sm:px-7 pt-6 pb-2">
        <SakoeLogo size="sm" />
        <div className="flex items-center gap-1.5">
          {isMerchant && (
            <Link
              href="/bayar/qr/buat"
              aria-label="Buat QR Pembayaran"
              title="Buat QR Pembayaran"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#0B43E6] transition hover:bg-[#EEF3FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B43E6]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h1M20 14h1" />
              </svg>
            </Link>
          )}
          <Link
            href="/pengaturan"
            aria-label="Pengaturan Akun"
            title="Pengaturan Akun"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#0B43E6] transition hover:bg-[#EEF3FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B43E6]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <section className="px-6 sm:px-7 pt-8 pb-7">
          <h1 className="text-[22px] leading-tight font-medium tracking-tight text-[#0B43E6]">
            Selamat Pagi,{" "}
            <span className="font-extrabold italic">{username}</span>
          </h1>
          <p className="mt-0.5 text-[13px] font-semibold text-[#0B43E6]">
            Gunakan uang Sakoe kamu dengan baik!
          </p>
          {userId && (
            <button
              type="button"
              onClick={handleCopyId}
              title="Salin ID User"
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B43E6] transition hover:bg-[#DCE7FF] cursor-pointer"
            >
              <span className="truncate max-w-[230px]">ID: {userId}</span>
              <span className="text-[10px] font-bold">
                {copiedId ? "✓ Disalin" : "Salin"}
              </span>
            </button>
          )}
        </section>

        <section className="flex flex-col gap-6 px-6 sm:px-7">
          {invites.length > 0 && (
            <div className="flex flex-col gap-3">
              {invites.map((inv) => {
                const isBusy = busySplitId === inv.split_id;
                return (
                  <div
                    key={inv.participant_id}
                    className="rounded-[12px] border-2 border-[#F58200] bg-[#FFFBEB] px-4 py-3 text-[#0B43E6]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#F58200]">
                          Undangan Split Bill
                        </p>
                        <p className="mt-0.5 text-[12.5px] font-bold text-[#0B2265]">
                          #{inv.host_username} mengajak bayar ke #
                          {inv.receiver_username}
                        </p>
                      </div>
                      <span className="shrink-0 text-[13px] font-extrabold text-[#0B43E6]">
                        {formatRupiahDot(inv.amount)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      {inv.invite_status === "PENDING" ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              router.push(
                                `/split-bill/peserta?split_id=${encodeURIComponent(inv.split_id)}`
                              )
                            }
                            className="rounded-full bg-[#0B43E6] px-3.5 py-1 text-[11px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] disabled:opacity-60 cursor-pointer"
                          >
                            Terima
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleRespondInvite(inv.split_id, "DECLINED")
                            }
                            className="rounded-full border border-[#0B43E6] bg-white px-3.5 py-1 text-[11px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] disabled:opacity-60 cursor-pointer"
                          >
                            Tolak
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handlePayInvite(inv.split_id)}
                          className="rounded-full bg-[#0B43E6] px-3.5 py-1 text-[11px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] disabled:opacity-60 cursor-pointer"
                        >
                          {isBusy ? "Membayar..." : "Bayar Bagianku"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {inviteError && (
                <p
                  role="alert"
                  className="text-[11.5px] font-semibold text-[#DC2626]"
                >
                  {inviteError}
                </p>
              )}
            </div>
          )}

          {/* Hero Balance Card */}
          <div className="relative flex min-h-[148px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] px-5 py-4">
            <div className="relative z-10 max-w-[62%]">
              <p className="text-[12.5px] font-medium text-[#FFEB1B]">
                Total uang Sakoe kamu!
              </p>
              <p className="mt-0.5 text-[29px] sm:text-[31px] leading-[1.15] font-extrabold tracking-tight text-[#FFEB1B]">
                {formatRupiahDot(balance)}
              </p>
              <p className="mt-3.5 mb-1.5 text-[10.5px] font-medium text-[#FFEB1B]">
                Mau tambah uang sakoe?
              </p>
              <button
                type="button"
                onClick={openAdminModal}
                className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#FFEB1B] px-3 py-1 text-[11px] font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98] cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 fill-current"
                  aria-hidden="true"
                >
                  <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z" />
                </svg>
                <span>Hubungi Admin</span>
              </button>
            </div>
            <div className="pointer-events-none absolute right-0 bottom-0 w-[42%] max-w-[166px] translate-x-[4.6%] translate-y-[0.5%] select-none">
              <Image
                src={uangSakoeImg}
                alt=""
                aria-hidden="true"
                preload
                fetchPriority="high"
                className="block h-auto w-full"
              />
            </div>
          </div>

          {/* Two-Column Feature Grid */}
          <div className="grid grid-cols-2 gap-6">
            {/* Cek Riwayat Transaksi */}
            <div className="relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5">
              <h2 className="relative z-10 text-[13.5px] leading-snug font-semibold text-[#FFEB1B]">
                Cek Riwayat
                <br />
                Transaksi
              </h2>
              <div className="pointer-events-none absolute bottom-0 left-0 w-[55%] -translate-x-[6.8%] translate-y-[1%] select-none">
                <Image
                  src={cekRiwayatImg}
                  alt=""
                  aria-hidden="true"
                  className="block h-auto w-full"
                />
              </div>
              <Link
                href="/riwayat"
                className="absolute right-2 bottom-2 z-10 rounded-[6px] bg-[#FFEB1B] px-2.5 py-1 text-[9.5px] leading-none font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98]"
              >
                Cek Riwayat!
              </Link>
            </div>

            {/* Pembayaran Cepat */}
            <div className="relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-[12px] bg-[#0B43E6] p-3.5">
              <h2 className="relative z-10 text-[13.5px] leading-snug font-semibold text-[#FFEB1B]">
                Pembayaran
                <br />
                Cepat
              </h2>
              <div className="pointer-events-none absolute right-0 bottom-0 w-[52%] translate-x-[7.3%] translate-y-[1%] select-none">
                <Image
                  src={bayarImg}
                  alt=""
                  aria-hidden="true"
                  className="block h-auto w-full"
                />
              </div>
              <Link
                href="/bayar"
                className="absolute bottom-2 left-2 z-10 rounded-[6px] bg-[#FFEB1B] px-2 py-1 text-[9px] leading-none font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98]"
              >
                Bayar Sekarang!
              </Link>
            </div>
          </div>

          {/* Split Bill Card */}
          <div className="relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[12px] border-[2.5px] border-[#F58200] bg-[#0B43E6] px-5 py-4">
            <div className="relative z-10 flex flex-1 flex-col justify-between max-w-[50%]">
              <h2 className="text-[15px] leading-snug font-semibold text-[#FFEB1B]">
                Bagi Pembayaran
                <br />
                Kamu!
              </h2>
              <Link
                href="/split-bill"
                className="mt-6 inline-flex items-center gap-1.5 self-start rounded-[7px] bg-[#FFEB1B] px-3 py-1 text-[11px] font-bold text-[#0B43E6] transition hover:brightness-95 active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border-[1.5px] border-[#0B43E6] text-[8px] font-extrabold leading-none"
                >
                  Rp
                </span>
                <span>Bagi Sekarang!</span>
              </Link>
            </div>
            <div className="pointer-events-none absolute right-0 bottom-0 w-[50%] max-w-[196px] translate-x-[4.2%] translate-y-[14.4%] select-none">
              <Image
                src={splitBillImg}
                alt=""
                aria-hidden="true"
                loading="eager"
                className="block h-auto w-full"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-auto px-6 sm:px-7 pt-12 pb-7">
        <nav
          aria-label="Navigasi utama"
          className="relative flex h-[60px] items-center justify-center rounded-[10px] bg-[#0B43E6] shadow-[0_8px_24px_rgba(11,67,230,0.22)]"
        >
          <Link
            href="/bayar/qr"
            aria-label="Scan QR untuk bayar"
            className="absolute -top-7 left-1/2 flex h-[68px] w-[68px] -translate-x-1/2 items-center justify-center rounded-full border-[6px] border-[#0B43E6] bg-white text-[#0B43E6] shadow-sm transition hover:scale-105 active:scale-95"
          >
            <svg
              viewBox="0 0 28 28"
              className="h-7 w-7"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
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
          </Link>
        </nav>
      </footer>

      <dialog
        ref={dialogRef}
        aria-labelledby="sakoe-action-title"
        onCancel={() => setAdminOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeAdminModal();
        }}
        className="sakoe-dialog m-auto w-[calc(100%-2rem)] max-w-[360px] rounded-[24px] border border-[#E4ECFF] bg-white p-6 text-[#0B43E6] shadow-2xl"
      >
        {adminOpen && (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="sakoe-action-title"
                  className="text-[18px] font-extrabold"
                >
                  Hubungi Admin Sakoe
                </h2>
                <p className="mt-1 text-[12.5px] text-[#475569]">
                  Top up saldo Sakoe kamu lewat admin resmi.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAdminModal}
                aria-label="Tutup dialog"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0B43E6] hover:bg-[#EEF3FF] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-[16px] bg-[#F4F7FC] p-4 text-[13px] text-[#0B2265]">
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">WhatsApp Admin</span>
                <span className="font-bold text-[#0B43E6]">
                  +62 812-3456-7890
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Jam Operasional</span>
                <span className="font-semibold">08.00 – 21.00 WIB</span>
              </div>
            </div>

            <button
              type="button"
              onClick={closeAdminModal}
              className="mt-5 h-11 w-full rounded-full bg-[#0B43E6] text-[14px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
