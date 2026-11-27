import { NextResponse } from "next/server";
import { getSession } from "../../../lib/auth";
import { logAudit } from "../../../lib/auditlogger";
import { query } from "../../../lib/db";
import { getClientIp } from "../../../lib/apiHelpers";
import { authorize } from "../../../lib/abac";

export async function POST(request) {
  try {
    const session = await getSession();
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, criticality } = body;

    if (!action || typeof action !== "string") {
      return NextResponse.json({ error: "Action is required" }, { status: 400 });
    }

    const allowedCrit = new Set(["Low", "Medium", "High", "Critical"]);
    const crit = allowedCrit.has(criticality) ? criticality : "Low";

    const success = await logAudit({
      action: action.slice(0, 200),
      criticality: crit,
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    if (!success) {
      return NextResponse.json({ error: "Failed to record audit log" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[AUDIT LOG POST]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const session = await getSession();
    const auth = await authorize(session, "auditlogs:read");
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const limit = Math.min(Math.max(parseInt(limitParam || "50", 10) || 50, 1), 200);

    const { rows } = await query(
      `SELECT
         a.id,
         a.action,
         a.criticality AS status,
         COALESCE(u.name, 'System') AS target,
         a.done_by_ip AS ip,
         a.time AS timestamp
       FROM auditlogs a
       LEFT JOIN users u ON a.done_by = u.id
       ORDER BY a.time DESC
       LIMIT $1`,
      [limit]
    );

    const { rows: activeSessionsRows } = await query(
      `SELECT COUNT(*) AS count FROM user_sessions WHERE active = TRUE AND expires_at > NOW()`
    ).catch(() => query(`SELECT COUNT(*) AS count FROM users WHERE is_logged_in = true`));

    const { rows: failedLoginsRows } = await query(`
      SELECT COUNT(*) AS count FROM auditlogs
      WHERE action LIKE 'INVALID_LOGIN_ATTEMPT%' OR action = 'INVALID_PASSWORD'
    `);
    const { rows: criticalEventsRows } = await query(`
      SELECT COUNT(*) AS count FROM auditlogs
      WHERE criticality IN ('High', 'Critical')
    `);

    const stats = {
      activeSessions: parseInt(activeSessionsRows[0].count, 10) || 0,
      failedLogins: parseInt(failedLoginsRows[0].count, 10) || 0,
      criticalEvents: parseInt(criticalEventsRows[0].count, 10) || 0,
    };

    return NextResponse.json({ success: true, logs: rows, stats });
  } catch (err) {
    console.error("[AUDIT LOG GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
