import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../lib/auth";
import { withTransaction } from "../../../../lib/db";

export async function POST(request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.id;
    const { reason = "Personal", notes = "" } = await request.json().catch(() => ({}));
    const now = new Date().toISOString();

    const result = await withTransaction(async (client) => {
      const { rows: sessions } = await client.query(
        `SELECT id, date FROM session_logs
         WHERE user_id = $1 AND status = 'ongoing'
         ORDER BY session_start_time DESC LIMIT 1
         FOR UPDATE`,
        [userId]
      );

      if (sessions.length === 0) {
        return { error: "No active session.", status: 404 };
      }

      const ongoing = sessions[0];

      const { rows: activeBreaks } = await client.query(
        `SELECT id FROM breaks WHERE session_id = $1 AND status = 'active' LIMIT 1`,
        [ongoing.id]
      );

      if (activeBreaks.length > 0) {
        return { error: "You already have an active break.", break_id: activeBreaks[0].id, status: 409 };
      }

      const breakId = randomUUID();
      await client.query(
        `INSERT INTO breaks (id, session_id, user_id, start_time, reason, notes, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
        [breakId, ongoing.id, userId, now, reason, notes || null]
      );

      await client.query(
        `UPDATE user_activity SET
          status = 'on_break',
          last_break_start = $1,
          updated_at = NOW()
         WHERE user_id = $2 AND date = $3`,
        [now, userId, ongoing.date]
      );

      return { success: true, message: "Break started.", break_id: breakId };
    });

    if (result.error) {
      return NextResponse.json(result, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[ACTIVITY:START-BREAK]", err);
    return NextResponse.json({ error: "Failed to start break." }, { status: 500 });
  }
}
