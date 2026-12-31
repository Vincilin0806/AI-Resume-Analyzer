"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";

export function UserAvatar({ size = 32 }: { size?: number }) {
  const { user } = useAuth();
  const initials = user?.full_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e1f3e8] font-bold text-[#26735e]"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      aria-hidden="true"
    >
      {user?.profile_picture_url ? (
        <Image
          src={apiUrl(user.profile_picture_url)}
          alt=""
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : initials}
    </span>
  );
}

export function UserAccountLink({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  return (
    <Link
      href="/profile"
      className="flex items-center gap-2 rounded-xl p-1.5 pl-2 transition-colors hover:bg-[#f1f8f4]"
      aria-label="Open My Profile"
    >
      <UserAvatar />
      <span className="hidden text-left sm:block">
        <span className="block max-w-36 truncate text-[11px] font-semibold text-[#244545]">
          {user?.full_name ?? "My account"}
        </span>
        <span className="block text-[9px] text-[#82918c]">
          {compact ? "My Profile" : "Profile settings"}
        </span>
      </span>
      {!compact && <ChevronDown size={14} className="hidden text-[#82918c] sm:block" />}
    </Link>
  );
}

export function SignOutButton({ light = false }: { light?: boolean }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");

  const handleSignOut = async () => {
    setError("");
    try {
      await signOut();
      router.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign out.");
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className={light
          ? "inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e7eeea] bg-white px-2.5 text-[10px] font-semibold text-[#56706a] hover:bg-[#f1f8f4] sm:px-3 sm:text-xs"
          : "mt-4 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[12px] font-medium text-[#b3c9c8] hover:bg-white/10"}
      >
        <LogOut size={light ? 14 : 16} /> Sign out
      </button>
      {error && <p role="alert" className={`px-2 pt-1 text-[10px] ${light ? "text-[#9b423b]" : "text-[#ffd0c7]"}`}>{error}</p>}
    </div>
  );
}
