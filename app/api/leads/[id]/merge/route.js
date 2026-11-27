import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { withTransaction } from "../../../../../lib/db";
import { authorize } from "../../../../../lib/abac";

export async function POST(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "leads:merge");
  if (!auth.allowed) return auth.response;

  const { id } = await params;
  try {
    const { target_id } = await request.json();
    if (!target_id || target_id === id) {
      return NextResponse.json({ error: "Invalid target lead." }, { status: 400 });
    }

    const result = await withTransaction(async (client) => {
      const { rows: [src] } = await client.query("SELECT * FROM leads WHERE id = $1 FOR UPDATE", [id]);
      const { rows: [tgt] } = await client.query("SELECT * FROM leads WHERE id = $1 FOR UPDATE", [target_id]);

      if (!src) return { error: "Source lead not found.", status: 404 };
      if (!tgt) return { error: "Target lead not found.", status: 404 };
      if (src.merged_into) return { error: "Source lead is already merged.", status: 409 };

      await client.query(
        `UPDATE leads SET
          email = COALESCE(NULLIF(email,''), $1),
          phone = COALESCE(NULLIF(phone,''), $2),
          company = COALESCE(NULLIF(company,''), $3),
          client_id = COALESCE(client_id, $4),
          deal_value = CASE WHEN COALESCE(deal_value, 0) = 0 THEN COALESCE($5, 0) ELSE deal_value END,
          notes = CASE WHEN notes IS NULL THEN $6 ELSE notes END,
          updated_at = NOW()
         WHERE id = $7`,
        [src.email, src.phone, src.company, src.client_id, src.deal_value, src.notes, target_id]
      );

      await client.query(
        "UPDATE leads SET is_duplicate = TRUE, merged_into = $1, updated_at = NOW() WHERE id = $2",
        [target_id, id]
      );

      await client.query("UPDATE lead_followups SET lead_id = $1 WHERE lead_id = $2", [target_id, id]);
      await client.query("UPDATE lead_interactions SET lead_id = $1 WHERE lead_id = $2", [target_id, id]);
      await client.query("UPDATE proposals SET lead_id = $1 WHERE lead_id = $2", [target_id, id]);
      await client.query("UPDATE lead_attachments SET lead_id = $1 WHERE lead_id = $2", [target_id, id]);

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload) VALUES ($1,$2,$3,'merged',$4)`,
        [randomUUID(), id, session.id, JSON.stringify({ into: target_id, target_name: tgt.name })]
      );
      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload) VALUES ($1,$2,$3,'merged',$4)`,
        [randomUUID(), target_id, session.id, JSON.stringify({ absorbed: id, source_name: src.name })]
      );

      return { success: true, message: "Leads merged.", target_id };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[LEAD:MERGE]", err);
    return NextResponse.json({ error: "Failed to merge leads." }, { status: 500 });
  }
}
