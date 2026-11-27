import { NextResponse } from "next/server";
import { getSession } from "../../../../../lib/auth";
import { query, withTransaction } from "../../../../../lib/db";
import { logAudit } from "../../../../../lib/auditlogger";
import { getClientIp, isAdmin } from "../../../../../lib/apiHelpers";

export async function POST(request, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const { id } = await params;

  try {
    const { attended_ids } = await request.json();

    const { rows } = await query("SELECT id, title, status FROM meetings WHERE id = $1", [id]);
    if (!rows[0]) return NextResponse.json({ error: "Meeting not found." }, { status: 404 });
    if (rows[0].status === "completed") {
      return NextResponse.json({ error: "Meeting is already concluded." }, { status: 409 });
    }

    const ids = Array.isArray(attended_ids) ? attended_ids : [];

    await withTransaction(async (client) => {
      await client.query(
        "UPDATE meetings SET status = 'completed', concluded_at = NOW(), updated_at = NOW() WHERE id = $1",
        [id]
      );
      await client.query("UPDATE meeting_attendees SET attended = FALSE WHERE meeting_id = $1", [id]);
      if (ids.length > 0) {
        await client.query(
          "UPDATE meeting_attendees SET attended = TRUE WHERE meeting_id = $1 AND user_id = ANY($2)",
          [id, ids]
        );
      }
    });

    await logAudit({
      action: `MEETING_CONCLUDED: ${rows[0].title}`,
      criticality: "Low",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, message: "Meeting concluded." });
  } catch (err) {
    console.error("[MEETINGS:CONCLUDE]", err);
    return NextResponse.json({ error: "Failed to conclude meeting." }, { status: 500 });
  }
}
