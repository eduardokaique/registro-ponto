import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

// PATCH /api/users/:id — ativar/desativar
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: { active?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body JSON inválido" }, { status: 400 });
  }

  const { active } = body;
  if (typeof active !== "boolean") {
    return NextResponse.json({ error: "Campo 'active' obrigatório (boolean)" }, { status: 400 });
  }

  // Verifica existência antes de atualizar (evita 500 com ID inválido)
  const existing = await prisma.user.findUnique({
    where: { id: params.id },
    select: { id: true, role: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Funcionário não encontrado" }, { status: 404 });
  }
  if (existing.role === "MANAGER") {
    return NextResponse.json({ error: "Não é possível desativar um gestor" }, { status: 403 });
  }

  const user = await prisma.user.update({
    where: { id: params.id },
    data: { active },
    select: { id: true, name: true, active: true },
  });

  return NextResponse.json(user);
}
