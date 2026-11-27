"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminDeleteButton({ serverId, serverName }: { serverId: string; serverName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (!window.confirm(`Delete "${serverName}" and all of its samples?`)) {
      return;
    }
    setLoading(true);
    await fetch(`/api/servers/${serverId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={loading}
      className="btn-ghost h-7 w-7 p-0 text-ink-500 hover:text-red-300"
      title="Delete server"
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </button>
  );
}
