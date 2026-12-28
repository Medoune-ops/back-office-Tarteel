import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "up" });
  } catch {
    // Never expose internal exception/connection details.
    return NextResponse.json(
      { status: "error", database: "down" },
      { status: 503 },
    );
  }
}
