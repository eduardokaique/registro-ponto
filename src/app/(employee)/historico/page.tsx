import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay, subDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { RecordType } from "@prisma/client";
import { calcWorkedMinutes, formatMinutes } from "@/lib/time-records";
import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";

const RECORD_LABELS: Record<RecordType, string> = {
  IN: "Entrada",
  OUT: "Saída",
  BREAK_START: "Início Pausa",
  BREAK_END: "Fim Pausa",
};

export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: { days?: string };
}) {
  const session = await getServerSession(authOptions);
  const daysBack = Math.min(Number(searchParams.days ?? 7), 31);

  const since = startOfDay(subDays(new Date(), daysBack - 1));
  const until = endOfDay(new Date());

  const records = await prisma.timeRecord.findMany({
    where: {
      userId: session!.user.id,
      timestamp: { gte: since, lte: until },
    },
    orderBy: { timestamp: "asc" },
  });

  // Agrupar por dia
  const byDay = new Map<string, typeof records>();
  for (const r of records) {
    const key = format(r.timestamp, "yyyy-MM-dd");
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(r);
  }

  const days = Array.from(byDay.entries()).reverse();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-800">Histórico de Ponto</h1>
          <p className="text-sm text-gray-500">{session!.user.name}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-sm text-brand-600 hover:underline">
            ← Voltar
          </Link>
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        {/* Filtro de período */}
        <div className="flex gap-2 text-sm">
          {[7, 14, 31].map((d) => (
            <Link
              key={d}
              href={`/historico?days=${d}`}
              className={`px-3 py-1 rounded-full border transition-colors ${
                daysBack === d
                  ? "bg-brand-600 text-white border-brand-600"
                  : "border-gray-300 text-gray-600 hover:border-brand-500"
              }`}
            >
              {d} dias
            </Link>
          ))}
        </div>

        {days.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-12">
            Nenhum registro encontrado no período.
          </p>
        )}

        {days.map(([dateKey, dayRecords]) => {
          const workedMin = calcWorkedMinutes(
            dayRecords.map((r) => ({ type: r.type as RecordType, timestamp: r.timestamp }))
          );
          const dateLabel = format(new Date(dateKey + "T12:00:00"), "EEEE, d 'de' MMMM", {
            locale: ptBR,
          });

          return (
            <div
              key={dateKey}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700 capitalize">
                  {dateLabel}
                </span>
                <span className="text-sm font-mono text-gray-800">
                  {workedMin > 0 ? formatMinutes(workedMin) : "--"}
                </span>
              </div>

              <ul className="space-y-2">
                {dayRecords.map((r) => (
                  <li key={r.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{RECORD_LABELS[r.type as RecordType]}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-800 font-mono">
                        {format(r.timestamp, "HH:mm")}
                      </span>
                      {!r.lat && (
                        <span className="text-xs text-gray-400" title="Sem geolocalização">
                          📍—
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </main>
    </div>
  );
}
