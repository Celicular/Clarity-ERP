import { NextResponse } from "next/server";
import { getSession } from "../../../../../../lib/auth";
import { query } from "../../../../../../lib/db";
import { authorize, evaluatePermission } from "../../../../../../lib/abac";

export async function POST(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  const { id } = await params;

  try {
    const body = await request.json();
    const { permission_key, target = null, env = {} } = body || {};
    if (!permission_key) {
      return NextResponse.json({ error: "permission_key is required." }, { status: 400 });
    }

    const { rows } = await query(
      `SELECT u.id, u.name, u.email, u.role, u.status, COALESCE(u.perm_version, 1) AS perm_version,
              ud.department, ud.designation, ud.role_template_id, ud.abac_attributes,
              sr.department AS sub_role_dept, sr.name AS sub_role_name
       FROM users u
       LEFT JOIN user_details ud ON ud.user_id = u.id
       LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
       WHERE u.id = $1 LIMIT 1`,
      [id]
    );
    const targetUser = rows[0];
    if (!targetUser) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const decision = await evaluatePermission({
      session: targetUser,
      permissionKey: permission_key,
      target,
      env,
    });

    return NextResponse.json({ success: true, decision });
  } catch (err) {
    console.error("[USER_PERMISSIONS:EXPLAIN]", err);
    return NextResponse.json({ error: "Failed to simulate permission." }, { status: 500 });
  }
}
