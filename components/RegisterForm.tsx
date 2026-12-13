"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NotchedInput } from "@/components/NotchedInput";
import { SakoeLogo } from "@/components/SakoeLogo";
import { register } from "@/lib/auth";
import { apiFetch } from "@/lib/http";

type RegisterStep = "email" | "otp" | "credentials";

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<RegisterStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpPreview, setOtpPreview] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const confirmError =
    passwordConfirm.length > 0 && passwordConfirm !== password
      ? "Konfirmasi password tidak cocok dengan password."
      : "";

  const handleRequestEmailOtp = async (
    e?: React.FormEvent<HTMLFormElement>
  ) => {
    e?.preventDefault();
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ otp_preview?: string }>(
        "/api/auth/register/request-otp",
        {
          method: "POST",
          body: { email: email.trim().toLowerCase() },
        }
      );
      setOtpPreview(res.otp_preview ?? "");
      setOtp("");
      setStep("otp");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Email sudah terdaftar atau tidak valid."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/register/verify-otp", {
        method: "POST",
        body: { email: email.trim().toLowerCase(), otp: otp.trim() },
      });
      setStep("credentials");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Kode persetujuan (OTP) tidak sesuai."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !e.currentTarget.checkValidity() || confirmError) return;

    setErrorMsg("");
    setSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      router.push("/login");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Pendaftaran gagal. Coba lagi."
      );
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col justify-center px-8 py-12">
      <div className="mx-auto w-full max-w-[330px]">
        <SakoeLogo size="lg" className="mx-auto" />
        <p className="mt-2 text-right text-[13.5px] font-medium text-[#0B43E6]">
          Selamat Datang Kawan!
        </p>

        {step === "email" && (
          <form
            onSubmit={handleRequestEmailOtp}
            className="mt-10 flex flex-col gap-4"
          >
            <NotchedInput
              id="register-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              defaultErrorText="Masukkan alamat email yang valid (contoh: kamu@email.com)."
            />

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
              className="mt-2 mx-auto h-[46px] w-[78%] rounded-full bg-[#0B43E6] text-[17px] font-extrabold tracking-tight text-[#FFEB1B] transition hover:bg-[#0834B8] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? "Memeriksa..." : "Kirim Persetujuan"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form
            onSubmit={handleVerifyOtp}
            className="mt-10 flex flex-col gap-4"
          >
            <p className="text-center text-[12.5px] text-[#475569]">
              Masukkan kode persetujuan 6 digit yang dikirim ke{" "}
              <span className="font-bold text-[#0B43E6]">{email}</span>.
            </p>
            {otpPreview && (
              <p className="rounded-[10px] bg-[#EEF3FF] px-3 py-2 text-center text-[12px] font-bold text-[#0B43E6]">
                Kode OTP: <span className="tracking-widest">{otpPreview}</span>
              </p>
            )}
            <NotchedInput
              id="register-otp"
              name="otp"
              label="Kode OTP"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />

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
              className="mt-2 mx-auto h-[46px] w-[78%] rounded-full bg-[#0B43E6] text-[17px] font-extrabold tracking-tight text-[#FFEB1B] transition hover:bg-[#0834B8] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? "Memverifikasi..." : "Verifikasi Email"}
            </button>

            <div className="flex items-center justify-between text-[11.5px] font-bold text-[#0B43E6]">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleRequestEmailOtp()}
                className="hover:underline cursor-pointer"
              >
                Kirim Ulang OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep("email");
                }}
                className="hover:underline cursor-pointer"
              >
                Ganti Email
              </button>
            </div>
          </form>
        )}

        {step === "credentials" && (
          <form
            onSubmit={handleCreateAccount}
            className="mt-10 flex flex-col gap-4"
          >
            <p className="text-center text-[12px] font-semibold text-[#16A34A]">
              Email {email} disetujui! Lengkapi akun kamu.
            </p>

            <NotchedInput
              id="register-username"
              name="username"
              label="Username"
              type="text"
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="next"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              defaultErrorText="Masukkan username yang diinginkan."
            />

            <NotchedInput
              id="register-password"
              name="password"
              label="Password"
              isPassword
              autoComplete="new-password"
              minLength={8}
              enterKeyHint="next"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              defaultErrorText="Password minimal 8 karakter."
            />

            <NotchedInput
              id="register-password-confirm"
              name="passwordConfirm"
              label="Password Confirm"
              isPassword
              autoComplete="new-password"
              minLength={8}
              enterKeyHint="done"
              required
              customError={confirmError}
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              defaultErrorText="Ulangi password minimal 8 karakter."
            />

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
              {submitting ? "Memproses..." : "Register"}
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-[1.5px] flex-1 bg-[#0B43E6]/75" />
          <span className="text-[11px] font-bold text-[#0B43E6]">OR</span>
          <span className="h-[1.5px] flex-1 bg-[#0B43E6]/75" />
        </div>

        <p className="text-center text-[10.5px] italic text-[#0B43E6]">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold hover:underline">
            Login disini
          </Link>
        </p>
      </div>
    </main>
  );
}
