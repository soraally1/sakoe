"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { BackButton } from "@/components/BackButton";
import { NotchedInput } from "@/components/NotchedInput";
import {
  clearSession,
  getToken,
  type SessionUser,
} from "@/lib/auth";
import { apiFetch } from "@/lib/http";

let cachedUserRaw: string | null | undefined;
let cachedUser: SessionUser | null = null;

function subscribeAuth(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getUserSnapshot(): SessionUser | null {
  const raw = window.localStorage.getItem("sakoe_user");
  if (raw === cachedUserRaw) return cachedUser;
  cachedUserRaw = raw;
  if (!raw) {
    cachedUser = null;
    return null;
  }
  try {
    cachedUser = JSON.parse(raw) as SessionUser;
  } catch {
    cachedUser = null;
  }
  return cachedUser;
}

function getUserServerSnapshot(): SessionUser | null {
  return null;
}

export function PengaturanClient() {
  const router = useRouter();
  const user = useSyncExternalStore(
    subscribeAuth,
    getUserSnapshot,
    getUserServerSnapshot
  );

  const [copiedId, setCopiedId] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const displayId = user?.sakoe_number?.trim() || user?.id || "-";

  const handleCopyId = async () => {
    if (!displayId || displayId === "-") return;
    try {
      await navigator.clipboard.writeText(displayId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({ type: "error", text: "Password baru minimal 8 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({
        type: "error",
        text: "Konfirmasi password baru tidak cocok.",
      });
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        token: getToken(),
        body: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({ type: "success", text: "Password berhasil diperbarui." });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "Gagal mengganti password.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    router.replace("/login");
  };

  return (
    <main className="flex-1 flex flex-col px-6 sm:px-7 pt-6 pb-8">
      <BackButton fallbackHref="/" />

      <h1 className="mt-7 text-[26px] leading-[1.12] font-extrabold tracking-tight text-[#0B43E6]">
        Pengaturan
      </h1>

      {/* Account Info Card */}
      <section className="mt-5 rounded-[16px] border-2 border-[#0B43E6] bg-white p-4 text-[#0B2265]">
        <div className="space-y-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#475569]">Username</span>
            <span className="font-extrabold text-[#0B43E6]">
              {user?.username || "-"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#475569]">User ID</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-[11.5px] font-bold text-[#0B43E6] hover:bg-[#DCE7FF] cursor-pointer"
            >
              <span>{displayId}</span>
              <span className="text-[10px]">
                {copiedId ? "✓ Disalin" : "Salin"}
              </span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#475569]">Email</span>
            <span className="truncate font-semibold">{user?.email || "-"}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[#E4ECFF] pt-2.5">
            <span className="text-[#475569]">Versi Aplikasi</span>
            <span className="font-bold text-[#0B43E6]">Sakoe v1.0.0</span>
          </div>
        </div>
      </section>

      {/* Menu Options */}
      <section className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            setShowPasswordForm((v) => !v);
            setShowHelp(false);
            setFeedback(null);
          }}
          className="flex h-12 items-center justify-between rounded-[12px] border-2 border-[#0B43E6] bg-white px-4 text-[13.5px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] cursor-pointer"
        >
          <span>Ganti Password</span>
          <span>{showPasswordForm ? "−" : "›"}</span>
        </button>

        {showPasswordForm && (
          <form
            onSubmit={handleChangePassword}
            className="flex flex-col gap-3.5 rounded-[14px] bg-[#F4F7FC] p-4"
          >
            <NotchedInput
              id="current-password"
              name="currentPassword"
              label="Password Saat Ini"
              isPassword
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <NotchedInput
              id="new-password"
              name="newPassword"
              label="Password Baru"
              isPassword
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <NotchedInput
              id="confirm-new-password"
              name="confirmPassword"
              label="Konfirmasi Password Baru"
              isPassword
              minLength={8}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {feedback && (
              <p
                role="alert"
                className={`text-[12px] font-semibold ${
                  feedback.type === "error"
                    ? "text-[#DC2626]"
                    : "text-[#16A34A]"
                }`}
              >
                {feedback.text}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-full bg-[#0B43E6] text-[13px] font-bold text-[#FFEB1B] transition hover:bg-[#0834B8] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Menyimpan..." : "Simpan Password"}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => {
            setShowHelp((v) => !v);
            setShowPasswordForm(false);
          }}
          className="flex h-12 items-center justify-between rounded-[12px] border-2 border-[#0B43E6] bg-white px-4 text-[13.5px] font-bold text-[#0B43E6] transition hover:bg-[#EEF3FF] cursor-pointer"
        >
          <span>Bantuan</span>
          <span>{showHelp ? "−" : "›"}</span>
        </button>

        {showHelp && (
          <div className="space-y-2 rounded-[14px] bg-[#F4F7FC] p-4 text-[12.5px] text-[#0B2265]">
            <p className="font-bold text-[#0B43E6]">Pusat Bantuan Sakoe</p>
            <p className="text-[#475569]">
              Butuh bantuan terkait top-up saldo, pembayaran, atau akun? Hubungi
              admin resmi Sakoe:
            </p>
            <p className="font-bold text-[#0B43E6]">
              WhatsApp: +62 812-3456-7890 (08.00 – 21.00 WIB)
            </p>
          </div>
        )}
      </section>

      <div className="mt-auto pt-8">
        <button
          type="button"
          onClick={handleLogout}
          className="h-11 w-full rounded-full border-2 border-[#DC2626] bg-white text-[13.5px] font-bold text-[#DC2626] transition hover:bg-[#FEF2F2] cursor-pointer"
        >
          Keluar Akun
        </button>
      </div>
    </main>
  );
}
