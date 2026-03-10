import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { RecordType } from "@prisma/client";
import { calcWorkedMinutes, formatMinutes } from "@/lib/time-records";
import {
  getEmployeeStatus,
  STATUS_LABEL,
  STATUS_COLOR,
} from "@/lib/employee-status";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { ExportButton } from "./export-button";
import Link from "next/link";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  const today = new Date();

  const employees = await prisma.user.findMany({
    where: { role: "EMPLOYEE", active: true },
    include: {
      records: {
        where: {
          timestamp: { gte: startOfDay(today), lte: endOfDay(today) },
        },
        orderBy: { timestamp: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const todayStr = format(today, "yyyy-MM-dd");

  const summary = {
    working:   employees.filter((e) => getEmployeeStatus(e.records.at(-1)?.type as RecordType ?? null) === "working").length,
    on_break:  employees.filter((e) => getEmployeeStatus(e.records.at(-1)?.type as RecordType ?? null) === "on_break").length,
    done:      employees.filter((e) => getEmployeeStatus(e.records.at(-1)?.type as RecordType ?? null) === "done").length,
    no_record: employees.filter((e) => getEmployeeStatus(e.records.at(-1)?.type as RecordType ?? null) === "no_record").length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-800">Painel do Gestor</h1>
          <p className="text-sm text-gray-500">
            {format(today, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/admin/funcionarios" className="text-sm text-brand-600 hover:underline">
            Gerenciar funcionários
          </Link>
          <ExportButton date={todayStr} />
          <SignOutButton />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Cards de resumo */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Trabalhando",  value: summary.working,   color: "text-green-600" },
            { label: "Em pausa",     value: summary.on_break,  color: "text-yellow-600" },
            { label: "Saíram",       value: summary.done,      color: "text-gray-600" },
            { label: "Sem registro", value: summary.no_record, color: "text-red-600" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-center">
              <p className={`text-3xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Tabela de funcionários */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-5 py-3">Funcionário</th>
                <th className="text-left px-5 py-3 hidden sm:table-cell">Depto</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-right px-5 py-3">Horas</th>
                <th className="text-right px-5 py-3">Geoloc</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.map((emp) => {
                const lastRecord = emp.records.at(-1) ?? null;
                const status = getEmployeeStatus(lastRecord?.type as RecordType ?? null);
                const worked = calcWorkedMinutes(
                  emp.records.map((r) => ({
                    type: r.type as RecordType,
                    timestamp: r.timestamp,
                  }))
                );
                const hasGeo = emp.records.some((r) => r.lat !== null);
                const missingGeo = emp.records.length > 0 && !hasGeo;

                return (
                  <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4 font-medium text-gray-800">{emp.name}</td>
                    <td className="px-5 py-4 text-gray-500 hidden sm:table-cell">
                      {emp.department ?? "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[status]}`}>
                        {STATUS_LABEL[status]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-gray-700">
                      {worked > 0 ? formatMinutes(worked) : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {missingGeo ? (
                        <span className="text-xs text-yellow-600" title="Sem geolocalização">⚠️</span>
                      ) : emp.records.length > 0 ? (
                        <span className="text-xs text-green-600">✓</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/admin/funcionario/${emp.id}`}
                        className="text-xs text-brand-600 hover:underline"
                      >
                        Detalhes
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
