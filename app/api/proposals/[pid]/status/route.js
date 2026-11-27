import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { withTransaction } from "../../../../../lib/db";

const TRANSITIONS = {
  draft: new Set(["sent"]),
  sent: new Set(["accepted", "rejected", "draft"]),
  rejected: new Set(["draft", "sent"]),
  accepted: new Set([]),
};

export async function PUT(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { pid } = await params;

  try {
    const { status } = await req.json();
    const VALID = ["draft", "sent", "accepted", "rejected"];
    if (!VALID.includes(status)) return NextResponse.json({ error: "Invalid status." }, { status: 400 });

    const result = await withTransaction(async (client) => {
      const { rows: [cur] } = await client.query(
        "SELECT id, lead_id, status, total FROM proposals WHERE id = $1 FOR UPDATE",
        [pid]
      );
      if (!cur) return { error: "Not found", status: 404 };
      if (cur.status === status) return { success: true };

      const allowed = TRANSITIONS[cur.status] || new Set();
      if (!allowed.has(status)) {
        return { error: `Cannot transition proposal from ${cur.status} to ${status}.`, status: 409 };
      }

      await client.query("UPDATE proposals SET status = $1, updated_at = NOW() WHERE id = $2", [status, pid]);

      if (status === "accepted") {
        await client.query(
          "UPDATE leads SET deal_value = $1, updated_at = NOW() WHERE id = $2",
          [cur.total, cur.lead_id]
        );
      }

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
         VALUES ($1,$2,$3,'proposal_status',$4)`,
        [randomUUID(), cur.lead_id, session.id, JSON.stringify({ pid, from: cur.status, status })]
      );

      return { success: true };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
