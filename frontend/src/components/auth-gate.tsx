"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, authError } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (loading || authError) return;
    if (!user && !isLoginPage) router.replace("/login");
    if (user && isLoginPage) router.replace("/");
  }, [authError, isLoginPage, loading, router, user]);

  if (authError && !isLoginPage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3faf6] px-4 text-[#31514a]">
        <div className="max-w-md rounded-2xl border border-[#f1d4ce] bg-white p-6 text-center shadow-sm">
          <p role="alert" className="text-sm leading-6 text-[#9b423b]">{authError}</p>
          <Link
            href="/login"
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#0d7771] px-4 text-xs font-semibold text-white"
          >
            Go to sign in
          </Link>
        </div>
      </main>
    );
  }

  if (loading || (isLoginPage ? Boolean(user) : !user)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3faf6] text-[#247b67]">
        <LoaderCircle size={28} className="animate-spin" aria-label="Loading account" />
      </main>
    );
  }

  return children;
}
