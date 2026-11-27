import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { withTransaction } from "../../../../lib/db";

function timeToSeconds(timeStr) {
  if (!timeStr) return null;
  const parts = timeStr.split(":").map(Number);
  return parts[0] * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
}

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
        `SELECT * FROM session_logs
         WHERE user_id = $1 AND status = 'ongoing'
         ORDER BY session_start_time DESC LIMIT 1
         FOR UPDATE`,
        [userId]
      );

      if (sessions.length === 0) {
        return { error: "No active session found.", status: 404 };
      }

      const sess = sessions[0];
      let breakCountDelta = 0;
      let breakSecsDelta = 0;

      const { rows: activeBreaks } = await client.query(
        `SELECT * FROM breaks WHERE session_id = $1 AND status = 'active' FOR UPDATE`,
        [sess.id]
      );

      for (const brk of activeBreaks) {
        const brkDur = Math.max(0, Math.floor((now.getTime() - new Date(brk.start_time).getTime()) / 1000));
        await client.query(
          `UPDATE breaks SET end_time = $1, duration = $2, status = 'completed', updated_at = NOW() WHERE id = $3`,
          [now.toISOString(), brkDur, brk.id]
        );
        breakCountDelta += 1;
        breakSecsDelta += brkDur;
      }

      const startTime = new Date(sess.session_start_time);
      const totalSecs = Math.max(0, Math.floor((now.getTime() - startTime.getTime()) / 1000));
      const breakSecs = (sess.total_break_duration || 0) + breakSecsDelta;
      const workSecs = Math.max(0, totalSecs - breakSecs);

      const { rows: details } = await client.query(
        "SELECT check_in_time, check_out_time FROM user_details WHERE user_id = $1",
        [userId]
      );

      let overtimeEarly = 0;
      let shiftHours = workSecs;
      let overtimeLate = 0;
      let requiredShiftDuration = 0;

      if (details.length > 0 && details[0].check_in_time && details[0].check_out_time) {
        const checkIn = timeToSeconds(details[0].check_in_time);
        const checkOut = timeToSeconds(details[0].check_out_time);

        const startSecs = startTime.getHours() * 3600 + startTime.getMinutes() * 60 + startTime.getSeconds();
        const endSecs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        const isOvernightShift = checkOut < checkIn;
        requiredShiftDuration = isOvernightShift ? (86400 - checkIn) + checkOut : checkOut - checkIn;

        if (!isOvernightShift) {
          if (startSecs < checkIn) {
            overtimeEarly = Math.min(workSecs, checkIn - startSecs);
          }
          if (endSecs > checkOut) {
            overtimeLate = Math.min(Math.max(0, workSecs - overtimeEarly), endSecs - checkOut);
          }
        }
        shiftHours = Math.max(0, workSecs - overtimeEarly - overtimeLate);
      }

      const totalOvertime = overtimeEarly + overtimeLate;
      const logoutDate = now.toISOString().split("T")[0];

      const { rows: prevShiftRows } = await client.query(
        `SELECT COALESCE(SUM(shift_hours), 0)::int AS prior_shift
         FROM session_logs WHERE user_id = $1 AND date = $2 AND status = 'completed'`,
        [userId, sess.date]
      );
      const cumulativeShift = (prevShiftRows[0]?.prior_shift || 0) + shiftHours;
      const dailyUndertime = requiredShiftDuration > 0 ? Math.max(0, requiredShiftDuration - cumulativeShift) : 0;

      await client.query(
        `UPDATE session_logs SET
          session_end_time     = $1,
          logout_date          = $2,
          session_duration     = $3,
          break_count          = break_count + $4,
          total_break_duration = total_break_duration + $5,
          status               = 'completed',
          overtime_early       = $6,
          shift_hours          = $7,
          overtime_late        = $8,
          total_overtime       = $9,
          undertime            = $10,
          updated_at           = NOW()
        WHERE id = $11`,
        [
          now.toISOString(),
          logoutDate,
          totalSecs,
          breakCountDelta,
          breakSecsDelta,
          overtimeEarly,
          shiftHours,
          overtimeLate,
          totalOvertime,
          dailyUndertime,
          sess.id,
        ]
      );

      await client.query(
        `UPDATE user_activity SET
          status            = 'logged_out',
          session_duration  = session_duration + $1,
          total_break_time  = total_break_time + $2,
          last_logged_out   = $3,
          last_break_end    = CASE WHEN $4 > 0 THEN $3 ELSE last_break_end END,
          total_shift_hours = total_shift_hours + $5,
          total_overtime    = total_overtime + $6,
          total_undertime   = $7,
          updated_at        = NOW()
        WHERE user_id = $8 AND date = $9`,
        [totalSecs, breakSecsDelta, now.toISOString(), breakCountDelta, shiftHours, totalOvertime, dailyUndertime, userId, sess.date]
      );

      return {
        success: true,
        message: "Session ended.",
        session_id: sess.id,
        duration: totalSecs,
        break_duration: breakSecs,
        shift_hours: shiftHours,
        overtime_early: overtimeEarly,
        overtime_late: overtimeLate,
        undertime: dailyUndertime,
      };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[ACTIVITY:END-SESSION]", err);
    return NextResponse.json({ error: "Failed to end session." }, { status: 500 });
  }
}
