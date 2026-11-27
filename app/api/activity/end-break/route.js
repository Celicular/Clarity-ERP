import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { withTransaction } from "../../../../lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.id;
    const now = new Date();

    const result = await withTransaction(async (client) => {
      const { rows: sessions } = await client.query(
        `SELECT id, date FROM session_logs
         WHERE user_id = $1 AND status = 'ongoing'
         ORDER BY session_start_time DESC LIMIT 1
         FOR UPDATE`,
        [userId]
      );

      if (sessions.length === 0) {
        return { error: "No active session found.", status: 404 };
      }

      const ongoing = sessions[0];
      const { rows: breaks } = await client.query(
        `SELECT * FROM breaks
         WHERE session_id = $1 AND status = 'active'
         LIMIT 1 FOR UPDATE`,
        [ongoing.id]
      );

      if (breaks.length === 0) {
        return { error: "No active break found.", status: 404 };
      }

      const brk = breaks[0];
      const startMs = new Date(brk.start_time).getTime();
      const duration = Math.max(0, Math.floor((now.getTime() - startMs) / 1000));

      await client.query(
        `UPDATE breaks SET end_time = $1, duration = $2, status = 'completed', updated_at = NOW() WHERE id = $3`,
        [now.toISOString(), duration, brk.id]
      );

      await client.query(
        `UPDATE session_logs SET
          break_count = break_count + 1,
          total_break_duration = total_break_duration + $1,
          updated_at = NOW()
         WHERE id = $2`,
        [duration, ongoing.id]
      );

      await client.query(
        `UPDATE user_activity SET
          status = 'logged_in',
          total_break_time = total_break_time + $1,
          last_break_end = $2,
          updated_at = NOW()
         WHERE user_id = $3 AND date = $4`,
        [duration, now.toISOString(), userId, ongoing.date]
      );

      return { success: true, message: "Break ended.", break_duration: duration };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[ACTIVITY:END-BREAK]", err);
    return NextResponse.json({ error: "Failed to end break." }, { status: 500 });
  }
}
