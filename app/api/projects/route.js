import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../lib/auth";
import { query, withTransaction } from "../../../lib/db";
import { authorize, buildSqlScopeFilter } from "../../../lib/abac";

export async function GET(req) {
  const session = await getSession();
  const auth = await authorize(session, "projects:read");
  if (!auth.allowed) return auth.response;

  let sql = `
    SELECT p.*,
      u.name AS created_by_name,
      d.name AS dev_name,
      l.name AS lead_name,
      c.name AS client_name
    FROM projects p
    LEFT JOIN users u ON u.id = p.created_by
    LEFT JOIN users d ON d.id = p.assigned_dev
    LEFT JOIN leads l ON l.id = p.lead_id
    LEFT JOIN clients c ON c.id = p.client_id
    WHERE 1=1
  `;
  const vals = [];
  const scopeClause = buildSqlScopeFilter(
    auth,
    { owner: "p.created_by", assigned: "p.assigned_dev" },
    vals,
    session
  );
  sql += ` AND ${scopeClause}`;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  if (status) {
    vals.push(status);
    sql += ` AND p.status = $${vals.length}`;
  }

  sql += " ORDER BY p.created_at DESC LIMIT 100";
  const { rows } = await query(sql, vals);
  return NextResponse.json({ success: true, projects: rows });
}

export async function POST(req) {
  const session = await getSession();
  const auth = await authorize(session, "projects:create");
  if (!auth.allowed) return auth.response;

  const { name, description, lead_id, client_id, dev_id, deadline, deal_value, priority } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Name required." }, { status: 400 });

  const pid = randomUUID();
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO projects (id, lead_id, client_id, created_by, assigned_dev, name, description, deadline, deal_value, priority)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        pid, lead_id || null, client_id || null, session.id, dev_id || null,
        name.trim(), description || null, deadline || null, Number(deal_value) || 0, priority || "Normal",
      ]
    );
    await client.query(
      `INSERT INTO project_activity (id, project_id, actor_id, event_type) VALUES ($1,$2,$3,'project_created')`,
      [randomUUID(), pid, session.id]
    );
  });
  return NextResponse.json({ success: true, id: pid });
}
