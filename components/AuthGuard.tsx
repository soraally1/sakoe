"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { getToken } from "@/lib/auth";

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

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribeAuth,
    getTokenSnapshot,
    getTokenServerSnapshot
  );

  useEffect(() => {
    if (token === null) {
      router.replace("/login");
    }
  }, [token, router]);

  if (!token || token === AUTH_LOADING) {
    return null;
  }

  return <>{children}</>;
}
