"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { NotchedInput } from "@/components/NotchedInput";
import { SakoeLogo } from "@/components/SakoeLogo";
import { login, saveSession } from "@/lib/auth";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !e.currentTarget.checkValidity()) return;

    setErrorMsg("");
    setSubmitting(true);
    try {
      const session = await login(email, password);
      saveSession(session);
      router.push(session.user.role === "ADMIN" ? "/admin" : "/");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Login gagal. Coba lagi."
      );
      setSubmitting(false);
    }
  };

  const openResetDialog = () => {
    setResetEmail(email);
    setResetSent(false);
    resetDialogRef.current?.showModal();
  };

  const closeResetDialog = () => {
    resetDialogRef.current?.close();
  };

  const handleResetSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) return;
    setResetSent(true);
  };

  return (
    <main className="flex-1 flex flex-col justify-center px-8 py-12">
      <div className="mx-auto w-full max-w-[330px]">
        <SakoeLogo size="lg" className="mx-auto" />
        <p className="mt-2 text-right text-[13.5px] font-medium text-[#0B43E6]">
          Selamat Datang Kembali Kawan!
        </p>

        <form onSubmit={handleSubmit} className="mt-12 flex flex-col gap-5">
          <NotchedInput
            id="login-email"
            name="email"
            label="Email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            defaultErrorText="Masukkan alamat email yang valid (contoh: kamu@email.com)."
          />

          <NotchedInput
            id="login-password"
            name="password"
            label="Password"
            isPassword
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            defaultErrorText="Masukkan password akun kamu."
          />

          <div className="-mt-2.5 text-right text-[10.5px] text-[#0B43E6]">
            <span>Lupa password? </span>
            <button
              type="button"
              onClick={openResetDialog}
              className="font-bold italic hover:underline cursor-pointer"
            >
              Reset Password disini
            </button>
          </div>

          <div className="my-1 flex items-center gap-3" aria-hidden="true">
            <span className="h-[1.5px] flex-1 bg-[#0B43E6]/75" />
            <span className="text-[11px] font-bold text-[#0B43E6]">OR</span>
            <span className="h-[1.5px] flex-1 bg-[#0B43E6]/75" />
          </div>

          <p className="text-center text-[10.5px] italic text-[#0B43E6]">
            Belum punya akun?{" "}
            <Link href="/register" className="font-bold hover:underline">
              Daftar disini
            </Link>
          </p>

          {errorMsg && (
            <p
              role="alert"
              className="text-center text-[12px] font-semibold text-[#DC2626]"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 mx-auto h-[46px] w-[74%] rounded-full bg-[#0B43E6] text-[20px] font-extrabold tracking-tight text-[#FFEB1B] transition hover:bg-[#0834B8] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? "Memproses..." : "Login"}
          </button>
        </form>
      </div>

      <dialog
        ref={resetDialogRef}
        aria-labelledby="reset-dialog-title"
        onClick={(e) => {
          if (e.target === resetDialogRef.current) closeResetDialog();
        }}
        className="sakoe-dialog m-auto w-[calc(100%-2rem)] max-w-[360px] rounded-[24px] border border-[#E4ECFF] bg-white p-6 text-[#0B43E6] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="reset-dialog-title" className="text-[18px] font-extrabold">
            Reset Password
          </h2>
          <button
            type="button"
            onClick={closeResetDialog}
            aria-label="Tutup dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#0B43E6] hover:bg-[#EEF3FF] cursor-pointer"
          >
            ✕
          </button>
        </div>

        {resetSent ? (
          <div className="mt-4 space-y-4">
            <p className="text-[13.5px] leading-relaxed text-[#0B2265]">
              Tautan reset password telah dikirim ke{" "}
              <span className="font-bold text-[#0B43E6]">{resetEmail}</span>{" "}
              (simulasi UI).
            </p>
            <button
              type="button"
              onClick={closeResetDialog}
              className="w-full h-11 rounded-full bg-[#0B43E6] text-[14px] font-bold text-[#FFEB1B] hover:bg-[#0834B8] cursor-pointer"
            >
              Selesai
            </button>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
            <p className="text-[13px] leading-relaxed text-[#475569]">
              Masukkan email terdaftar untuk menerima tautan reset password.
            </p>
            <NotchedInput
              id="reset-email"
              name="resetEmail"
              label="Email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              enterKeyHint="send"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              defaultErrorText="Masukkan alamat email yang valid."
            />
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#0B43E6] text-[14px] font-bold text-[#FFEB1B] hover:bg-[#0834B8] cursor-pointer"
            >
              Kirim Tautan Reset
            </button>
          </form>
        )}
      </dialog>
    </main>
  );
}
