import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "up" });
  } catch (e) {
    return NextResponse.json(
      { status: "error", database: "down", message: process.env.NODE_ENV === "production" ? "Database unavailable" : String(e) },
      { status: 503 },
    );
  }
}
