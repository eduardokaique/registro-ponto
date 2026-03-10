import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { RecordType } from "@prisma/client";
import { getNextValidTypes } from "@/lib/time-records";
import { startOfDay, endOfDay } from "date-fns";

// GET /api/time-records?date=YYYY-MM-DD&userId=xxx
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const dateParam = searchParams.get("date");
  const userIdParam = searchParams.get("userId");

  // Funcionário só acessa próprios registros
  const targetUserId =
    session.user.role === "MANAGER" && userIdParam
      ? userIdParam
      : session.user.id;

  const where: Record<string, unknown> = { userId: targetUserId };

  if (dateParam) {
    const date = new Date(dateParam);
    where.timestamp = { gte: startOfDay(date), lte: endOfDay(date) };
  }

  const records = await prisma.timeRecord.findMany({
    where,
    orderBy: { timestamp: "asc" },
  });

  return NextResponse.json(records);
}

// POST /api/time-records
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  let body: { type?: unknown; lat?: unknown; lng?: unknown; notes?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body JSON inválido" }, { status: 400 });
  }

  const { type, lat, lng, notes } = body;

  if (!Object.values(RecordType).includes(type as RecordType)) {
    return NextResponse.json({ error: "Tipo de registro inválido" }, { status: 400 });
  }

  // Validar lat/lng
  const validLat = lat === undefined || lat === null ||
    (typeof lat === "number" && isFinite(lat) && lat >= -90 && lat <= 90);
  const validLng = lng === undefined || lng === null ||
    (typeof lng === "number" && isFinite(lng) && lng >= -180 && lng <= 180);

  if (!validLat || !validLng) {
    return NextResponse.json({ error: "Coordenadas de geolocalização inválidas" }, { status: 400 });
  }

  // Validar notes
  if (notes !== undefined && notes !== null && (typeof notes !== "string" || notes.length > 200)) {
    return NextResponse.json({ error: "Observação deve ter no máximo 200 caracteres" }, { status: 400 });
  }

  // Validar sequência: busca o último registro do dia
  const today = new Date();
  const lastRecord = await prisma.timeRecord.findFirst({
    where: {
      userId: session.user.id,
      timestamp: { gte: startOfDay(today), lte: endOfDay(today) },
    },
    orderBy: { timestamp: "desc" },
  });

  const validNext = getNextValidTypes(lastRecord?.type ?? null);
  if (!validNext.includes(type as RecordType)) {
    return NextResponse.json(
      { error: `Registro inválido. Próximo esperado: ${validNext.join(" ou ")}` },
      { status: 422 }
    );
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ?? null;

  const record = await prisma.timeRecord.create({
    data: {
      userId: session.user.id,
      type: type as RecordType,
      lat: typeof lat === "number" ? lat : null,
      lng: typeof lng === "number" ? lng : null,
      ip,
      notes: typeof notes === "string" ? notes.trim() || null : null,
    },
  });

  return NextResponse.json(record, { status: 201 });
}
