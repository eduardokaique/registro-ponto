import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import {
  startOfDay, endOfDay, subDays,
  parseISO, format,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { RecordType } from "@prisma/client";
import { calcWorkedMinutes, formatMinutes } from "@/lib/time-records";
import Link from "next/link";

const RECORD_LABELS: Record<RecordType, string> = {
  IN:          "Entrada",
  OUT:         "Saída",
  BREAK_START: "Início Pausa",
  BREAK_END:   "Fim Pausa",
};

export default async function FuncionarioPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { from?: string; to?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") notFound();

  const employee = await prisma.user.findUnique({
    where: { id: params.id, role: "EMPLOYEE" },
  });
  if (!employee) notFound();

  const toDate = searchParams.to ? parseISO(searchParams.to) : new Date();
  const fromDate = searchParams.from
    ? parseISO(searchParams.from)
    : subDays(toDate, 6);

  const records = await prisma.timeRecord.findMany({
    where: {
      userId: employee.id,
      timestamp: { gte: startOfDay(fromDate), lte: endOfDay(toDate) },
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
  const fromStr = format(fromDate, "yyyy-MM-dd");
  const toStr = format(toDate, "yyyy-MM-dd");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-800">{employee.name}</h1>
          <p className="text-sm text-gray-500">{employee.department ?? "—"}</p>
        </div>
        <div className="flex items-center gap-4">
          <a
            href={`/api/reports/export?from=${fromStr}&to=${toStr}`}
            className="text-sm bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Exportar CSV
          </a>
          <Link href="/admin" className="text-sm text-brand-600 hover:underline">
            ← Voltar
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        {/* Filtro de período */}
        <form method="GET" className="flex gap-2 items-end text-sm">
          <div>
            <label className="block text-xs text-gray-500 mb-1">De</label>
            <input
              type="date"
              name="from"
              defaultValue={fromStr}
              max={toStr}
              className="border border-gray-300 rounded-lg px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Até</label>
            <input
              type="date"
              name="to"
              defaultValue={toStr}
              min={fromStr}
              className="border border-gray-300 rounded-lg px-2 py-1"
            />
          </div>
          <button
            type="submit"
            className="bg-gray-800 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Filtrar
          </button>
        </form>

        {days.length === 0 && (
          <p className="text-sm text-gray-500 text-center py-12">
            Nenhum registro no período selecionado.
          </p>
        )}

        {days.map(([dateKey, dayRecords]) => {
          const worked = calcWorkedMinutes(
            dayRecords.map((r) => ({ type: r.type as RecordType, timestamp: r.timestamp }))
          );
          const dateLabel = format(new Date(dateKey + "T12:00:00"), "EEEE, d 'de' MMMM", {
            locale: ptBR,
          });

          return (
            <div
              key={dateKey}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm font-semibold text-gray-700 capitalize">
                  {dateLabel}
                </span>
                <span className="text-sm font-mono text-gray-800">
                  {worked > 0 ? formatMinutes(worked) : "—"}
                </span>
              </div>

              <ul className="space-y-2">
                {dayRecords.map((r) => (
                  <li key={r.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {RECORD_LABELS[r.type as RecordType]}
                    </span>
                    <div className="flex items-center gap-3 text-right">
                      <span className="font-mono text-gray-800">
                        {format(r.timestamp, "HH:mm")}
                      </span>
                      {r.lat ? (
                        <a
                          href={`https://maps.google.com/?q=${r.lat},${r.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-brand-600 hover:underline"
                          title={`${r.lat?.toFixed(4)}, ${r.lng?.toFixed(4)}`}
                        >
                          📍 Ver
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400">📍—</span>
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
