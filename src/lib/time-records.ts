import { RecordType } from "@prisma/client";

// Sequência válida de registros
const NEXT_VALID: Record<RecordType | "NONE", RecordType[]> = {
  NONE:        ["IN"],
  IN:          ["BREAK_START", "OUT"],
  BREAK_START: ["BREAK_END"],
  BREAK_END:   ["BREAK_START", "OUT"],
  OUT:         ["IN"],
};

export function getNextValidTypes(last: RecordType | null): RecordType[] {
  return NEXT_VALID[last ?? "NONE"];
}

export const RECORD_LABELS: Record<RecordType, string> = {
  IN:          "Entrada",
  OUT:         "Saída",
  BREAK_START: "Início de Pausa",
  BREAK_END:   "Fim de Pausa",
};

export const RECORD_COLORS: Record<RecordType, string> = {
  IN:          "bg-green-500 hover:bg-green-600",
  OUT:         "bg-red-500 hover:bg-red-600",
  BREAK_START: "bg-yellow-500 hover:bg-yellow-600",
  BREAK_END:   "bg-blue-500 hover:bg-blue-600",
};

/**
 * Calcula minutos trabalhados a partir de registros ordenados do dia.
 * Se o turno ainda está aberto (sem OUT), contabiliza até agora.
 * Se está em pausa, não contabiliza o tempo de pausa atual.
 */
export function calcWorkedMinutes(
  records: { type: RecordType; timestamp: Date }[],
  now: Date = new Date()
): number {
  let totalMs = 0;
  let entryTime: Date | null = null;
  let breakStart: Date | null = null;

  for (const r of records) {
    if (r.type === "IN") {
      entryTime = r.timestamp;
    }
    if (r.type === "BREAK_START" && entryTime) {
      // Acumula tempo trabalhado até a pausa
      totalMs += r.timestamp.getTime() - entryTime.getTime();
      entryTime = null;
      breakStart = r.timestamp;
    }
    if (r.type === "BREAK_END") {
      breakStart = null;
      entryTime = r.timestamp; // retoma contagem a partir do fim da pausa
    }
    if (r.type === "OUT" && entryTime) {
      totalMs += r.timestamp.getTime() - entryTime.getTime();
      entryTime = null;
    }
  }

  // Turno ainda aberto (sem OUT e sem pausa ativa): conta até agora
  if (entryTime && !breakStart) {
    totalMs += now.getTime() - entryTime.getTime();
  }

  return Math.max(0, Math.floor(totalMs / 60000));
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${m.toString().padStart(2, "0")}`;
}
