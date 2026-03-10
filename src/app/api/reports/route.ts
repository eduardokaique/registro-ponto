import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay, parseISO } from "date-fns";

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD&userId=xxx
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const userIdParam = searchParams.get("userId");

  const from = fromParam ? startOfDay(parseISO(fromParam)) : startOfDay(new Date());
  const to = toParam ? endOfDay(parseISO(toParam)) : endOfDay(new Date());

  const users = await prisma.user.findMany({
    where: {
      role: "EMPLOYEE",
      active: true,
      ...(userIdParam ? { id: userIdParam } : {}),
    },
    include: {
      records: {
        where: { timestamp: { gte: from, lte: to } },
        orderBy: { timestamp: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(users);
}
