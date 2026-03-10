import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay } from "date-fns";

// DELETE /api/test/cleanup?email=xxx — apenas em ambiente de desenvolvimento
export async function DELETE(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available in production" }, { status: 403 });
  }

  const email = req.nextUrl.searchParams.get("email");
  if (!email) {
    return NextResponse.json({ error: "email obrigatório" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
  }

  const today = new Date();
  const deleted = await prisma.timeRecord.deleteMany({
    where: {
      userId: user.id,
      timestamp: { gte: startOfDay(today), lte: endOfDay(today) },
    },
  });

  return NextResponse.json({ deleted: deleted.count });
}
