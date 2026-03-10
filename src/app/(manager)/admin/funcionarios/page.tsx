import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { NovoFuncionarioForm } from "./novo-funcionario-form";
import { ToggleAtivoButton } from "./toggle-ativo-button";

export default async function FuncionariosPage() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") notFound();

  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, department: true, active: true },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-800">Gerenciar Funcionários</h1>
        <Link href="/admin" className="text-sm text-brand-600 hover:underline">
          ← Painel
        </Link>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Formulário de novo funcionário */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Novo funcionário</h2>
          <NovoFuncionarioForm />
        </div>

        {/* Lista de funcionários */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-5 py-3">Nome</th>
                <th className="text-left px-5 py-3 hidden sm:table-cell">E-mail</th>
                <th className="text-left px-5 py-3 hidden sm:table-cell">Depto</th>
                <th className="text-center px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-medium text-gray-800">{u.name}</td>
                  <td className="px-5 py-4 text-gray-500 hidden sm:table-cell">{u.email}</td>
                  <td className="px-5 py-4 text-gray-500 hidden sm:table-cell">{u.department ?? "—"}</td>
                  <td className="px-5 py-4 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      u.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}>
                      {u.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <ToggleAtivoButton id={u.id} active={u.active} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
