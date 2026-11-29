"use client";

import { Loader2, Lock, Shield, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminRoleButton({
  userId,
  role,
  disabled,
  owner,
}: {
  userId: string;
  role: string;
  disabled?: boolean;
  owner?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    const next = role === "admin" ? "user" : "admin";
    if (!window.confirm(`Change this account to ${next}?`)) {
      return;
    }
    setLoading(true);
    setError("");
    const response = await fetch(`/api/admin/users/${userId}/role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: next }),
    });
    setLoading(false);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not update the role");
      return;
    }
    router.refresh();
  }

  if (owner) {
    return (
      <span
        title="Set by ADMIN_EMAILS. This account cannot be demoted."
        className="inline-flex items-center gap-1 text-[11px] text-ink-600"
      >
        <Lock className="h-3 w-3" /> protected
      </span>
    );
  }

  if (disabled) {
    return <span className="text-[11px] text-ink-600">you</span>;
  }

  return (
    <div>
      <button type="button" onClick={toggle} disabled={loading} className="btn-ghost h-7 px-2 text-[11px]">
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : role === "admin" ? (
          <ShieldOff className="h-3 w-3" />
        ) : (
          <Shield className="h-3 w-3" />
        )}
        {role === "admin" ? "Make user" : "Make admin"}
      </button>
      {error && <p className="mt-1 text-[10px] text-red-300">{error}</p>}
    </div>
  );
}
