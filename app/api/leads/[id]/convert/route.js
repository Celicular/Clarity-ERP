import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { withTransaction } from "../../../../../lib/db";
import { authorize } from "../../../../../lib/abac";

export async function POST(req, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "leads:convert");
  if (!auth.allowed) return auth.response;
  const { id } = await params;

  try {
    const { name, description, deadline, dev_id, deal_value, priority = "Normal" } = await req.json();

    const result = await withTransaction(async (client) => {
      const { rows: [lead] } = await client.query("SELECT * FROM leads WHERE id = $1 FOR UPDATE", [id]);
      if (!lead) return { error: "Lead not found", status: 404 };

      const { rows: existingProj } = await client.query(
        "SELECT id FROM projects WHERE lead_id = $1 LIMIT 1",
        [id]
      );
      if (existingProj.length > 0) {
        return { error: "A project already exists for this lead.", project_id: existingProj[0].id, status: 409 };
      }

      const pid = randomUUID();
      await client.query(
        `INSERT INTO projects (id, lead_id, client_id, created_by, assigned_dev, name, description, deadline, deal_value, priority)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          pid,
          id,
          lead.client_id || null,
          session.id,
          dev_id || null,
          name || lead.name,
          description || null,
          deadline || null,
          Number(deal_value ?? lead.deal_value ?? 0) || 0,
          priority,
        ]
      );

      if (lead.status_slug !== "won") {
        await client.query(
          "UPDATE leads SET status_slug = 'won', updated_at = NOW() WHERE id = $1",
          [id]
        );
        await client.query(
          `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
           VALUES ($1,$2,$3,'status_changed',$4)`,
          [randomUUID(), id, session.id, JSON.stringify({ from: lead.status_slug, to: "won" })]
        );
      }

      await client.query(
        `INSERT INTO project_activity (id, project_id, actor_id, event_type, payload)
         VALUES ($1,$2,$3,'project_created',$4)`,
        [randomUUID(), pid, session.id, JSON.stringify({ lead_id: id, dev_id })]
      );

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
         VALUES ($1,$2,$3,'project_created',$4)`,
        [randomUUID(), id, session.id, JSON.stringify({ project_id: pid })]
      );

      return { success: true, id: pid };
    });

    if (result.error) {
      return NextResponse.json(result, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[CONVERT]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
