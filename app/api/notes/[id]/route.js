import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { query } from "../../../../lib/db";
import { isAdmin } from "../../../../lib/apiHelpers";

export async function PATCH(request, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const { status, topic, description, elevated_to } = await request.json();

    const { rows } = await query("SELECT * FROM notes WHERE id = $1", [id]);
    if (!rows[0]) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    const note = rows[0];
    const isOwner = note.created_by === session.id;
    const isAssignee = note.elevated_to === session.id;
    const admin = isAdmin(session);

    if (!isOwner && !isAssignee && !admin) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const sets = [];
    const vals = [];
    let idx = 1;

    if (status) {
      const validStatuses = ["pending", "in_progress", "complete"];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      sets.push(`status = $${idx++}`);
      vals.push(status);
    }
    if ((isOwner || admin) && topic) {
      sets.push(`topic = $${idx++}`);
      vals.push(topic);
    }
    if ((isOwner || admin) && description) {
      sets.push(`description = $${idx++}`);
      vals.push(description);
    }
    if ((isOwner || admin) && elevated_to !== undefined) {
      sets.push(`elevated_to = $${idx++}`);
      vals.push(elevated_to || null);
    }

    if (sets.length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

    sets.push(`updated_at = NOW()`);
    vals.push(id);
    await query(`UPDATE notes SET ${sets.join(", ")} WHERE id = $${idx}`, vals);

    return NextResponse.json({ success: true, message: "Note updated." });
  } catch (err) {
    console.error("[NOTES:PATCH]", err);
    return NextResponse.json({ error: "Failed to update note." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const { rows } = await query("SELECT created_by FROM notes WHERE id = $1", [id]);
    if (!rows[0]) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    if (rows[0].created_by !== session.id && !isAdmin(session)) {
      return NextResponse.json({ error: "You can only delete your own notes." }, { status: 403 });
    }

    await query("DELETE FROM notes WHERE id = $1", [id]);
    return NextResponse.json({ success: true, message: "Note deleted." });
  } catch (err) {
    console.error("[NOTES:DELETE]", err);
    return NextResponse.json({ error: "Failed to delete note." }, { status: 500 });
  }
}
