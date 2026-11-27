import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../lib/auth";
import { query, withTransaction } from "../../../../lib/db";
import { authorize, bumpUsersPermVersion, PERMISSION_MAP } from "../../../../lib/abac";
import { logAudit } from "../../../../lib/auditlogger";
import { getClientIp } from "../../../../lib/apiHelpers";

export async function GET(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:read");
  if (!auth.allowed) return auth.response;

  const { id } = await params;
  try {
    const [{ rows: tpls }, { rows: grants }, { rows: members }] = await Promise.all([
      query(`SELECT * FROM role_templates WHERE id = $1 LIMIT 1`, [id]),
      query(`SELECT * FROM role_template_permissions WHERE template_id = $1`, [id]),
      query(
        `SELECT u.id, u.name, u.email, u.status
         FROM user_details ud
         JOIN users u ON u.id = ud.user_id
         WHERE ud.role_template_id = $1
         ORDER BY u.name ASC`,
        [id]
      ),
    ]);

    if (!tpls[0]) return NextResponse.json({ error: "Role template not found." }, { status: 404 });
    return NextResponse.json({ success: true, template: { ...tpls[0], grants, members } });
  } catch (err) {
    console.error("[ROLE_TEMPLATES:GET_ONE]", err);
    return NextResponse.json({ error: "Failed to load role template." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_roles");
  if (!auth.allowed) return auth.response;

  const { id } = await params;

  try {
    const { rows: existing } = await query(`SELECT * FROM role_templates WHERE id = $1 LIMIT 1`, [id]);
    if (!existing[0]) return NextResponse.json({ error: "Role template not found." }, { status: 404 });

    const body = await request.json();
    const {
      name = existing[0].name,
      description = existing[0].description,
      base_role = existing[0].base_role,
      department = existing[0].department,
      grants,
    } = body || {};

    if (!name?.trim()) return NextResponse.json({ error: "Template name is required." }, { status: 400 });

    const affectedUsers = await withTransaction(async (client) => {
      await client.query(
        `UPDATE role_templates
         SET name = $2, description = $3, base_role = $4, department = $5, updated_at = NOW()
         WHERE id = $1`,
        [id, name.trim(), String(description ?? ""), base_role, department ?? ""]
      );

      if (Array.isArray(grants)) {
        await client.query(`DELETE FROM role_template_permissions WHERE template_id = $1`, [id]);
        for (const g of grants) {
          if (!PERMISSION_MAP[g.permission_key]) continue;
          const effect = g.effect === "DENY" ? "DENY" : "ALLOW";
          const scope = ["all", "department", "assigned", "own"].includes(g.scope) ? g.scope : "all";
          const cond = g.condition && typeof g.condition === "object" ? g.condition : {};
          await client.query(
            `INSERT INTO role_template_permissions (id, template_id, permission_key, effect, scope, condition)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [`rtp-${randomUUID().slice(0, 10)}`, id, g.permission_key, effect, scope, JSON.stringify(cond)]
          );
        }
      }

      const { rows: members } = await client.query(
        `SELECT user_id FROM user_details WHERE role_template_id = $1`,
        [id]
      );
      return members.map((m) => m.user_id);
    });

    if (affectedUsers.length > 0) {
      await bumpUsersPermVersion(query, affectedUsers);
    }

    await logAudit({
      action: `Updated role template "${name.trim()}" (${affectedUsers.length} user(s) updated)`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, affectedUsers: affectedUsers.length });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json({ error: "A role template with that name already exists." }, { status: 409 });
    }
    console.error("[ROLE_TEMPLATES:PUT]", err);
    return NextResponse.json({ error: "Failed to update role template." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_roles");
  if (!auth.allowed) return auth.response;

  const { id } = await params;
  try {
    const { rows: existing } = await query(`SELECT * FROM role_templates WHERE id = $1 LIMIT 1`, [id]);
    if (!existing[0]) return NextResponse.json({ error: "Role template not found." }, { status: 404 });

    const affectedUsers = await withTransaction(async (client) => {
      const { rows: members } = await client.query(
        `SELECT user_id FROM user_details WHERE role_template_id = $1`,
        [id]
      );
      await client.query(`DELETE FROM role_templates WHERE id = $1`, [id]);
      return members.map((m) => m.user_id);
    });

    if (affectedUsers.length > 0) {
      await bumpUsersPermVersion(query, affectedUsers);
    }

    await logAudit({
      action: `Deleted role template "${existing[0].name}"`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[ROLE_TEMPLATES:DELETE]", err);
    return NextResponse.json({ error: "Failed to delete role template." }, { status: 500 });
  }
}
