import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { query, withTransaction } from "../../../../../lib/db";
import { authorize, bumpUsersPermVersion } from "../../../../../lib/abac";
import { logAudit } from "../../../../../lib/auditlogger";
import { getClientIp } from "../../../../../lib/apiHelpers";

export async function POST(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_roles");
  if (!auth.allowed) return auth.response;

  const { id } = await params;

  try {
    const body = await request.json();
    const { userIds = [], syncDepartment = true } = body || {};

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: "Select at least one user to assign." }, { status: 400 });
    }

    const { rows: tpls } = await query(`SELECT * FROM role_templates WHERE id = $1 LIMIT 1`, [id]);
    const tpl = tpls[0];
    if (!tpl) return NextResponse.json({ error: "Role template not found." }, { status: 404 });

    await withTransaction(async (client) => {
      for (const uid of userIds) {
        await client.query(
          `INSERT INTO user_details (id, user_id, full_name, phone_number, department, role_template_id)
           SELECT $1, u.id, COALESCE(u.name, ''), '', $3, $4
           FROM users u WHERE u.id = $2
           ON CONFLICT (user_id) DO UPDATE SET
             role_template_id = EXCLUDED.role_template_id,
             department = CASE WHEN $5 THEN COALESCE(NULLIF($3, ''), user_details.department) ELSE user_details.department END,
             updated_at = NOW()`,
          [randomUUID(), uid, tpl.department || "", tpl.id, Boolean(syncDepartment)]
        );
      }
    });

    await bumpUsersPermVersion(query, userIds);

    await logAudit({
      action: `Bulk-assigned role template "${tpl.name}" to ${userIds.length} user(s)`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, assignedCount: userIds.length });
  } catch (err) {
    console.error("[ROLE_TEMPLATES:ASSIGN]", err);
    return NextResponse.json({ error: "Failed to assign role template." }, { status: 500 });
  }
}
