import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { query, withTransaction } from "../../../../../lib/db";
import {
  authorize,
  bumpUsersPermVersion,
  getUserCapabilities,
  PERMISSIONS,
  PERMISSION_MAP,
} from "../../../../../lib/abac";
import { logAudit } from "../../../../../lib/auditlogger";
import { getClientIp } from "../../../../../lib/apiHelpers";

async function loadTargetSession(userId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.status, COALESCE(u.perm_version, 1) AS perm_version,
            ud.department, ud.designation, ud.role_template_id, ud.abac_attributes,
            rt.name AS role_template_name,
            sr.department AS sub_role_dept, sr.name AS sub_role_name
     FROM users u
     LEFT JOIN user_details ud ON ud.user_id = u.id
     LEFT JOIN role_templates rt ON rt.id = ud.role_template_id
     LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
     WHERE u.id = $1 LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function GET(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  const { id } = await params;
  try {
    const target = await loadTargetSession(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const caps = await getUserCapabilities(target);
    return NextResponse.json({
      success: true,
      user: {
        id: target.id,
        name: target.name,
        email: target.email,
        role: target.role,
        status: target.status,
        department: target.department,
        sub_role_dept: target.sub_role_dept,
        sub_role_name: target.sub_role_name,
        role_template_id: target.role_template_id || "",
        role_template_name: target.role_template_name || "",
        abac_attributes: target.abac_attributes || {},
      },
      ...caps,
      catalog: PERMISSIONS,
    });
  } catch (err) {
    console.error("[USER_PERMISSIONS:GET]", err);
    return NextResponse.json({ error: "Failed to load user permissions." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  const { id } = await params;

  try {
    const target = await loadTargetSession(id);
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const body = await request.json();
    const {
      role_template_id,
      abac_attributes,
      overrides,
    } = body || {};

    await withTransaction(async (client) => {
      if (role_template_id !== undefined || abac_attributes !== undefined) {
        const nextTplId = role_template_id === "" ? null : role_template_id ?? target.role_template_id ?? null;
        const nextAttrs =
          abac_attributes !== undefined && typeof abac_attributes === "object"
            ? abac_attributes
            : target.abac_attributes || {};

        await client.query(
          `INSERT INTO user_details (id, user_id, full_name, phone_number, role_template_id, abac_attributes)
           VALUES ($1, $2, $3, '', $4, $5)
           ON CONFLICT (user_id) DO UPDATE SET
             role_template_id = EXCLUDED.role_template_id,
             abac_attributes = EXCLUDED.abac_attributes,
             updated_at = NOW()`,
          [randomUUID(), id, target.name || "", nextTplId, JSON.stringify(nextAttrs)]
        );
      }

      if (Array.isArray(overrides)) {
        for (const ov of overrides) {
          if (!PERMISSION_MAP[ov.permission_key]) continue;
          if (ov.effect === "INHERIT" || !ov.effect) {
            await client.query(
              `DELETE FROM user_permission_overrides WHERE user_id = $1 AND permission_key = $2`,
              [id, ov.permission_key]
            );
            continue;
          }

          if (!["ALLOW", "DENY"].includes(ov.effect)) continue;
          const scope = ["all", "department", "assigned", "own"].includes(ov.scope) ? ov.scope : "all";
          const cond = ov.condition && typeof ov.condition === "object" ? ov.condition : {};
          const expiresAt = ov.expires_at ? new Date(ov.expires_at).toISOString() : null;

          await client.query(
            `INSERT INTO user_permission_overrides
               (id, user_id, permission_key, effect, scope, condition, reason, granted_by, expires_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
             ON CONFLICT (user_id, permission_key) DO UPDATE SET
               effect = EXCLUDED.effect,
               scope = EXCLUDED.scope,
               condition = EXCLUDED.condition,
               reason = EXCLUDED.reason,
               granted_by = EXCLUDED.granted_by,
               expires_at = EXCLUDED.expires_at,
               updated_at = NOW()`,
            [
              `upo-${randomUUID().slice(0, 10)}`,
              id,
              ov.permission_key,
              ov.effect,
              scope,
              JSON.stringify(cond),
              ov.reason || null,
              session.id,
              expiresAt,
            ]
          );
        }
      }
    });

    await bumpUsersPermVersion(query, [id]);

    await logAudit({
      action: `Updated custom ABAC access / role template for user ${target.email}`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    const refreshedTarget = await loadTargetSession(id);
    const caps = await getUserCapabilities(refreshedTarget);

    return NextResponse.json({
      success: true,
      user: {
        id: refreshedTarget.id,
        name: refreshedTarget.name,
        email: refreshedTarget.email,
        role: refreshedTarget.role,
        role_template_id: refreshedTarget.role_template_id || "",
        role_template_name: refreshedTarget.role_template_name || "",
        abac_attributes: refreshedTarget.abac_attributes || {},
      },
      ...caps,
    });
  } catch (err) {
    console.error("[USER_PERMISSIONS:PUT]", err);
    return NextResponse.json({ error: "Failed to save user permissions." }, { status: 500 });
  }
}
