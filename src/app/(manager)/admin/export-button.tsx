"use client";

import { useState } from "react";
import { format, subDays } from "date-fns";

interface Props {
  date: string;
}

export function ExportButton({ date }: Props) {
  const [from, setFrom] = useState(format(subDays(new Date(), 6), "yyyy-MM-dd"));
  const [to, setTo] = useState(date);
  const [open, setOpen] = useState(false);

  function handleExport() {
    window.location.href = `/api/reports/export?from=${from}&to=${to}`;
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="text-sm bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg transition-colors"
      >
        Exportar CSV
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-10 bg-white border border-gray-200 rounded-xl shadow-lg p-4 w-64 space-y-3">
          <p className="text-sm font-semibold text-gray-700">Período de exportação</p>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-gray-500">De</label>
              <input
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm mt-0.5"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Até</label>
              <input
                type="date"
                value={to}
                min={from}
                onChange={(e) => setTo(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm mt-0.5"
              />
            </div>
          </div>
          <button
            onClick={handleExport}
            className="w-full bg-brand-600 hover:bg-brand-700 text-white text-sm py-2 rounded-lg transition-colors"
          >
            Baixar CSV
          </button>
        </div>
      )}
    </div>
  );
}
