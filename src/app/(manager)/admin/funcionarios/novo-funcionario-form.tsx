"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NovoFuncionarioForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", department: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Erro ao criar funcionário.");
      return;
    }

    setForm({ name: "", email: "", department: "", password: "" });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        { label: "Nome completo", field: "name", type: "text", required: true },
        { label: "E-mail", field: "email", type: "email", required: true },
        { label: "Departamento", field: "department", type: "text", required: false },
        { label: "Senha inicial", field: "password", type: "password", required: true },
      ].map(({ label, field, type, required }) => (
        <div key={field}>
          <label className="block text-xs text-gray-500 mb-1">{label}</label>
          <input
            type={type}
            required={required}
            value={form[field as keyof typeof form]}
            onChange={set(field)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      ))}

      {error && (
        <p className="sm:col-span-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
        >
          {loading ? "Criando..." : "Criar funcionário"}
        </button>
      </div>
    </form>
  );
}
