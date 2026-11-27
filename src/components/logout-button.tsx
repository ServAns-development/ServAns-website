"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={loading}
      className={
        compact
          ? "grid h-8 w-8 place-items-center rounded-md text-ink-400 transition-colors hover:bg-white/5 hover:text-white"
          : "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink-300 transition-colors hover:bg-white/5 hover:text-white"
      }
      title="Sign out"
    >
      <LogOut className="h-4 w-4" />
      {!compact && <span>{loading ? "Signing out…" : "Sign out"}</span>}
    </button>
  );
}
