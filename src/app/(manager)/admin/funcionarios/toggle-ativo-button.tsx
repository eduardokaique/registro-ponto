"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ToggleAtivoButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`text-xs px-3 py-1 rounded-lg border transition-colors disabled:opacity-50 ${
        active
          ? "border-red-300 text-red-600 hover:bg-red-50"
          : "border-green-300 text-green-600 hover:bg-green-50"
      }`}
    >
      {loading ? "..." : active ? "Desativar" : "Ativar"}
    </button>
  );
}
