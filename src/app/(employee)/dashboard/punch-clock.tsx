"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RecordType } from "@prisma/client";
import {
  getNextValidTypes,
  RECORD_LABELS,
  RECORD_COLORS,
} from "@/lib/time-records";

interface Props {
  lastRecordType: RecordType | null;
}

export function PunchClock({ lastRecordType }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "loading" | "denied">("idle");
  const [notes, setNotes] = useState("");

  const validTypes = getNextValidTypes(lastRecordType);

  async function getCoords(): Promise<{ lat: number; lng: number } | null> {
    if (!navigator.geolocation) return null;
    setGeoStatus("loading");
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGeoStatus("idle");
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          setGeoStatus("denied");
          resolve(null); // não bloqueia o registro
        },
        { timeout: 5000 }
      );
    });
  }

  async function handlePunch(type: RecordType) {
    setFeedback(null);
    const coords = await getCoords();

    const res = await fetch("/api/time-records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, ...coords, notes: notes.trim() || undefined }),
    });

    if (!res.ok) {
      const data = await res.json();
      setFeedback({ ok: false, message: data.error ?? "Erro ao registrar ponto." });
      return;
    }

    setFeedback({ ok: true, message: `${RECORD_LABELS[type]} registrada com sucesso!` });
    setNotes("");
    startTransition(() => router.refresh());
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
      <h2 className="text-sm font-semibold text-gray-600">Registrar ponto</h2>

      {geoStatus === "loading" && (
        <p className="text-xs text-gray-400">Obtendo localização...</p>
      )}
      {geoStatus === "denied" && (
        <p className="text-xs text-yellow-600">
          Localização não disponível — registro será salvo sem geolocalização.
        </p>
      )}

      <div>
        <label className="block text-xs text-gray-500 mb-1">Observação (opcional)</label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex: home office, atraso justificado..."
          maxLength={200}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(["IN", "OUT", "BREAK_START", "BREAK_END"] as RecordType[]).map((type) => {
          const isValid = validTypes.includes(type);
          return (
            <button
              key={type}
              onClick={() => handlePunch(type)}
              disabled={!isValid || isPending}
              className={`
                py-3 rounded-xl text-white text-sm font-medium transition-all
                ${isValid ? RECORD_COLORS[type] : "bg-gray-200 text-gray-400 cursor-not-allowed"}
                ${isPending ? "opacity-50" : ""}
              `}
            >
              {RECORD_LABELS[type]}
            </button>
          );
        })}
      </div>

      {feedback && (
        <p
          className={`text-sm px-3 py-2 rounded-lg ${
            feedback.ok
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
