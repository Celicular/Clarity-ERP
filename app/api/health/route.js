import { NextResponse } from "next/server";
import { query } from "../../../lib/db";

export async function GET() {
  try {
    await query("SELECT 1");
    return NextResponse.json({ ok: true, service: "clarity-crm-app", db: "connected" });
  } catch {
    return NextResponse.json({ ok: false, service: "clarity-crm-app", db: "unreachable" }, { status: 503 });
  }
}
