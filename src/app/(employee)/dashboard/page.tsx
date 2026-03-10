import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay } from "date-fns";
import { PunchClock } from "./punch-clock";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { calcWorkedMinutes, formatMinutes } from "@/lib/time-records";
import { RecordType } from "@prisma/client";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const today = new Date();
  const records = await prisma.timeRecord.findMany({
    where: {
      userId: session!.user.id,
      timestamp: { gte: startOfDay(today), lte: endOfDay(today) },
    },
    orderBy: { timestamp: "asc" },
  });

  const lastRecord = records[records.length - 1] ?? null;
  const workedMinutes = calcWorkedMinutes(
    records.map((r) => ({ type: r.type as RecordType, timestamp: r.timestamp }))
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-800">Olá, {session!.user.name}</h1>
          <p className="text-sm text-gray-500">
            {today.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a href="/historico" className="text-sm text-brand-600 hover:underline">
            Ver histórico
          </a>
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        {/* Horas trabalhadas hoje */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
          <p className="text-sm text-gray-500 mb-1">Horas trabalhadas hoje</p>
          <p className="text-4xl font-bold text-gray-800">
            {workedMinutes > 0 ? formatMinutes(workedMinutes) : "--"}
          </p>
        </div>

        {/* Botões de ponto */}
        <PunchClock lastRecordType={lastRecord?.type ?? null} />

        {/* Registros do dia */}
        {records.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-sm font-semibold text-gray-600 mb-4">Registros de hoje</h2>
            <ul className="space-y-3">
              {records.map((r) => (
                <li key={r.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700 font-medium">
                    {{
                      IN: "Entrada",
                      OUT: "Saída",
                      BREAK_START: "Início de Pausa",
                      BREAK_END: "Fim de Pausa",
                    }[r.type]}
                  </span>
                  <div className="text-right">
                    <span className="text-gray-800">
                      {new Date(r.timestamp).toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {!r.lat && (
                      <span className="ml-2 text-xs text-gray-400" title="Sem geolocalização">
                        📍—
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
