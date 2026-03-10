import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { startOfDay, endOfDay, parseISO, format } from "date-fns";
import { RecordType } from "@prisma/client";
import { calcWorkedMinutes, formatMinutes } from "@/lib/time-records";

// GET /api/reports/export?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const fromParam = searchParams.get("from") ?? format(new Date(), "yyyy-MM-dd");
  const toParam = searchParams.get("to") ?? fromParam;

  const from = startOfDay(parseISO(fromParam));
  const to = endOfDay(parseISO(toParam));

  const users = await prisma.user.findMany({
    where: { role: "EMPLOYEE", active: true },
    include: {
      records: {
        where: { timestamp: { gte: from, lte: to } },
        orderBy: { timestamp: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows: string[] = [
    "Nome,Departamento,Data,Entrada,Saída,Início Pausa,Fim Pausa,Total Trabalhado,Geoloc",
  ];

  for (const user of users) {
    // Agrupar por dia
    const byDay = new Map<string, typeof user.records>();
    for (const r of user.records) {
      const key = format(r.timestamp, "yyyy-MM-dd");
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key)!.push(r);
    }

    for (const [day, records] of Array.from(byDay.entries())) {
      const get = (type: RecordType) => {
        const found = records.find((r: { type: string }) => r.type === type);
        return found ? format((found as { timestamp: Date }).timestamp, "HH:mm") : "";
      };

      const worked = calcWorkedMinutes(
        records.map((r: { type: string; timestamp: Date }) => ({
          type: r.type as RecordType,
          timestamp: r.timestamp,
        }))
      );

      const hasGeo = records.some((r: { lat: number | null }) => r.lat !== null);

      rows.push(
        [
          `"${user.name}"`,
          `"${user.department ?? ""}"`,
          day,
          get("IN"),
          get("OUT"),
          get("BREAK_START"),
          get("BREAK_END"),
          worked > 0 ? formatMinutes(worked) : "",
          hasGeo ? "sim" : "não",
        ].join(",")
      );
    }
  }

  const csv = rows.join("\n");
  const filename = `ponto_${fromParam}_${toParam}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
