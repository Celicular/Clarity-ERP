import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../lib/auth";
import { query, withTransaction } from "../../../lib/db";
import { detectDuplicates } from "../../../lib/leadDuplicates";
import { authorize, buildSqlScopeFilter } from "../../../lib/abac";

export async function GET(request) {
  const session = await getSession();
  const auth = await authorize(session, "leads:read");
  if (!auth.allowed) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "";
    const source = searchParams.get("source") || "";
    const criticality = searchParams.get("criticality") || "";
    const assigned = searchParams.get("assigned_to") || "";
    const search = searchParams.get("search") || "";

    let sql = `
      SELECT
        l.*,
        ls.label AS status_label,
        ls.color AS status_color,
        ls.position AS status_position,
        u.name AS assigned_to_name,
        cb.name AS created_by_name,
        (
          l.status_slug = 'new_lead'
          AND NOT EXISTS (
            SELECT 1 FROM lead_activity la
            WHERE la.lead_id = l.id
              AND la.event_type <> 'created'
          )
        ) AS unattended,
        EXISTS (
          SELECT 1 FROM lead_followups lf
          WHERE lf.lead_id = l.id AND lf.status = 'pending'
        ) AS has_followup,
        (
          SELECT MIN(lf.due_at) FROM lead_followups lf
          WHERE lf.lead_id = l.id AND lf.status = 'pending'
        ) AS next_followup_at
      FROM leads l
      LEFT JOIN lead_statuses ls ON ls.slug = l.status_slug
      LEFT JOIN users u ON u.id = l.assigned_to
      LEFT JOIN users cb ON cb.id = l.created_by
      WHERE l.merged_into IS NULL
    `;
    const params = [];
    const scopeClause = buildSqlScopeFilter(
      auth,
      { owner: "l.created_by", assigned: "l.assigned_to" },
      params,
      session
    );
    sql += ` AND ${scopeClause}`;
    let idx = params.length + 1;

    if (status) { sql += ` AND l.status_slug = $${idx++}`; params.push(status); }
    if (source) { sql += ` AND l.source = $${idx++}`; params.push(source); }
    if (criticality) { sql += ` AND l.criticality = $${idx++}`; params.push(criticality); }
    if (assigned) { sql += ` AND l.assigned_to = $${idx++}`; params.push(assigned); }
    if (search) {
      sql += ` AND (l.name ILIKE $${idx} OR l.email ILIKE $${idx} OR l.phone ILIKE $${idx} OR l.company ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }

    sql += " ORDER BY ls.position ASC, l.created_at DESC";

    const { rows } = await query(sql, params);
    return NextResponse.json({ success: true, leads: rows });
  } catch (err) {
    console.error("[LEADS:GET]", err);
    return NextResponse.json({ error: "Failed to fetch leads." }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getSession();
  const auth = await authorize(session, "leads:create");
  if (!auth.allowed) return auth.response;

  try {
    const body = await request.json();
    const {
      name, email, phone, company,
      source = "Manual",
      criticality = "Normal",
      notes,
      assigned_to,
      status_slug,
      deal_value = 0,
      client_id = null,
      force,
    } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: "Lead name is required." }, { status: 400 });
    }

    if (!force) {
      const dupes = await detectDuplicates({ email, phone, name, company });
      if (dupes.length > 0) {
        return NextResponse.json({ duplicate: true, duplicates: dupes }, { status: 409 });
      }
    }

    let resolvedStatus = "new_lead";
    if (status_slug) {
      const { rows: st } = await query("SELECT slug FROM lead_statuses WHERE slug = $1", [status_slug]);
      if (st[0]) resolvedStatus = st[0].slug;
    } else {
      const { rows: def } = await query("SELECT slug FROM lead_statuses WHERE is_default = TRUE LIMIT 1");
      if (def[0]) resolvedStatus = def[0].slug;
    }

    const id = randomUUID();
    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO leads (id, name, email, phone, company, source, criticality, status_slug, assigned_to, client_id, deal_value, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          id, name.trim(), email || null, phone || null, company || null,
          source, criticality, resolvedStatus, assigned_to || null,
          client_id || null, Number(deal_value) || 0, notes || null, session.id,
        ]
      );

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
         VALUES ($1,$2,$3,'created',$4)`,
        [randomUUID(), id, session.id, JSON.stringify({ name, email, phone, source, status_slug: resolvedStatus })]
      );
    });

    return NextResponse.json({ success: true, message: "Lead created.", id });
  } catch (err) {
    console.error("[LEADS:POST]", err);
    return NextResponse.json({ error: "Failed to create lead." }, { status: 500 });
  }
}
