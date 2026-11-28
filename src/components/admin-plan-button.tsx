"use client";

import { Crown, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminPlanButton({
  userId,
  plan,
}: {
  userId: string;
  plan: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    const next = plan === "premium" ? "free" : "premium";
    if (
      !window.confirm(
        next === "premium"
          ? "Give this account Premium (unlimited servers)?"
          : "Downgrade this account to the free plan?",
      )
    ) {
      return;
    }
    setLoading(true);
    setError("");
    const response = await fetch(`/api/admin/users/${userId}/plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: next }),
    });
    setLoading(false);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not update the plan");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button type="button" onClick={toggle} disabled={loading} className="btn-ghost h-7 px-2 text-[11px]">
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : plan === "premium" ? (
          <X className="h-3 w-3" />
        ) : (
          <Crown className="h-3 w-3" />
        )}
        {plan === "premium" ? "Make free" : "Give Premium"}
      </button>
      {error && <p className="mt-1 text-[10px] text-red-300">{error}</p>}
    </div>
  );
}
