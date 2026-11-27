import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../lib/auth";
import { query, withTransaction } from "../../../lib/db";
import { authorize, PERMISSION_MAP, ensureAbacBootstrapped } from "../../../lib/abac";
import { logAudit } from "../../../lib/auditlogger";
import { getClientIp } from "../../../lib/apiHelpers";

export async function GET() {
  const session = await getSession();
  const auth = await authorize(session, "users:read");
  if (!auth.allowed) return auth.response;

  try {
    await ensureAbacBootstrapped();
    const [{ rows: templates }, { rows: grants }] = await Promise.all([
      query(`
        SELECT rt.*,
          (SELECT COUNT(*)::int FROM user_details ud WHERE ud.role_template_id = rt.id) AS assigned_count
        FROM role_templates rt
        ORDER BY rt.is_system DESC, rt.name ASC
      `),
      query(`SELECT * FROM role_template_permissions ORDER BY template_id, permission_key`),
    ]);

    const grantsByTpl = new Map();
    for (const g of grants) {
      if (!grantsByTpl.has(g.template_id)) grantsByTpl.set(g.template_id, []);
      grantsByTpl.get(g.template_id).push(g);
    }

    const enriched = templates.map((t) => ({
      ...t,
      grants: grantsByTpl.get(t.id) || [],
    }));

    return NextResponse.json({ success: true, templates: enriched });
  } catch (err) {
    console.error("[ROLE_TEMPLATES:GET]", err);
    return NextResponse.json({ error: "Failed to load role templates." }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_roles");
  if (!auth.allowed) return auth.response;

  try {
    const body = await request.json();
    const {
      name,
      description = "",
      base_role = "EMPLOYEE",
      department = "",
      grants = [],
    } = body || {};

    if (!name?.trim()) {
      return NextResponse.json({ error: "Template name is required." }, { status: 400 });
    }
    if (!["ADMIN", "EMPLOYEE"].includes(base_role)) {
      return NextResponse.json({ error: "Invalid base role." }, { status: 400 });
    }

    const validDepts = ["", "Development", "Sales", "HR", "Finance"];
    if (!validDepts.includes(department)) {
      return NextResponse.json({ error: "Invalid department." }, { status: 400 });
    }

    const tplId = `tpl-${randomUUID().slice(0, 8)}`;

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO role_templates (id, name, description, base_role, department, is_system, created_by)
         VALUES ($1, $2, $3, $4, $5, FALSE, $6)`,
        [tplId, name.trim(), description.trim(), base_role, department, session.id]
      );

      for (const g of Array.isArray(grants) ? grants : []) {
        if (!PERMISSION_MAP[g.permission_key]) continue;
        const effect = g.effect === "DENY" ? "DENY" : "ALLOW";
        const scope = ["all", "department", "assigned", "own"].includes(g.scope) ? g.scope : "all";
        const cond = g.condition && typeof g.condition === "object" ? g.condition : {};
        await client.query(
          `INSERT INTO role_template_permissions (id, template_id, permission_key, effect, scope, condition)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (template_id, permission_key) DO UPDATE SET
             effect = EXCLUDED.effect,
             scope = EXCLUDED.scope,
             condition = EXCLUDED.condition`,
          [`rtp-${randomUUID().slice(0, 10)}`, tplId, g.permission_key, effect, scope, JSON.stringify(cond)]
        );
      }
    });

    await logAudit({
      action: `Created role template "${name.trim()}" (${tplId})`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, id: tplId });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json({ error: "A role template with that name already exists." }, { status: 409 });
    }
    console.error("[ROLE_TEMPLATES:POST]", err);
    return NextResponse.json({ error: "Failed to create role template." }, { status: 500 });
  }
}
