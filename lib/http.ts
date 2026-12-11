const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://sakoe-backend.vercel.app"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const ERROR_ID: Record<string, string> = {
  "invalid email or password": "Email atau password salah.",
  "username or email already exists": "Username atau email sudah terdaftar.",
  "password must be at least 8 characters": "Password minimal 8 karakter.",
  "username, email, and password are required":
    "Username, email, dan password wajib diisi.",
  "email and password are required": "Email dan password wajib diisi.",
  "authorization bearer token is required":
    "Sesi kamu berakhir. Silakan login lagi.",
  "invalid or expired token": "Sesi kamu berakhir. Silakan login lagi.",
  "admin access required": "Kamu tidak punya akses admin.",
  "user not found": "Pengguna tidak ditemukan.",
  "amount must be greater than zero": "Jumlah top up harus lebih dari 0.",
  "top-up amount exceeds the maximum balance":
    "Jumlah top up melebihi batas saldo maksimal.",
};

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
}

export async function apiFetch<T>(
  path: string,
  { method = "GET", body, token }: RequestOptions = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.",
      0
    );
  }

  const data: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const raw = (data as { error?: string } | null)?.error ?? "";
    throw new ApiError(
      ERROR_ID[raw] ?? "Terjadi kesalahan. Coba lagi.",
      res.status
    );
  }

  return data as T;
}