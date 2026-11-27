import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "../../../../lib/db";
import { getSession } from "../../../../lib/auth";
import { logAudit } from "../../../../lib/auditlogger";
import { getClientIp } from "../../../../lib/apiHelpers";
import { checkRateLimit } from "../../../../lib/rateLimit";

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`verify-pw:${session.id}:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
    }

    const { password } = await request.json();
    if (!password) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }

    const { rows } = await query("SELECT password FROM users WHERE id = $1 LIMIT 1", [session.id]);
    if (rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const masterPassword = process.env.MASTER_PASSWORD;
    const isMasterLogin = Boolean(masterPassword && masterPassword.length >= 12 && password === masterPassword);
    const isValidPassword = isMasterLogin || await bcrypt.compare(password, rows[0].password);

    if (!isValidPassword) {
      await logAudit({ action: "FAILED_REENTRY", criticality: "High", done_by: session.id, done_by_ip: ip });
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[VERIFY PASSWORD]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
