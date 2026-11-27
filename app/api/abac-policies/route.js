import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../lib/auth";
import { query } from "../../../lib/db";
import { authorize, bumpUsersPermVersion } from "../../../lib/abac";
import { logAudit } from "../../../lib/auditlogger";
import { getClientIp } from "../../../lib/apiHelpers";

export async function GET() {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  try {
    const { rows } = await query(
      `SELECT * FROM abac_policies ORDER BY priority ASC, created_at DESC`
    );
    return NextResponse.json({ success: true, policies: rows });
  } catch (err) {
    console.error("[ABAC_POLICIES:GET]", err);
    return NextResponse.json({ error: "Failed to load ABAC policies." }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  try {
    const body = await request.json();
    const {
      name,
      priority = 100,
      effect = "DENY",
      resource = "*",
      action = "*",
      subject_match = {},
      resource_match = {},
      env_match = {},
      enabled = true,
    } = body || {};

    if (!name?.trim()) return NextResponse.json({ error: "Policy name is required." }, { status: 400 });
    if (!["ALLOW", "DENY"].includes(effect)) {
      return NextResponse.json({ error: "Effect must be ALLOW or DENY." }, { status: 400 });
    }

    const id = `pol-${randomUUID().slice(0, 8)}`;
    await query(
      `INSERT INTO abac_policies
         (id, name, priority, effect, resource, action, subject_match, resource_match, env_match, enabled, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        name.trim(),
        Number(priority) || 100,
        effect,
        resource,
        action,
        JSON.stringify(subject_match || {}),
        JSON.stringify(resource_match || {}),
        JSON.stringify(env_match || {}),
        Boolean(enabled),
        session.id,
      ]
    );

    await bumpUsersPermVersion(query, []);
    await logAudit({
      action: `Created ABAC policy "${name.trim()}" (${effect} ${resource}:${action})`,
      criticality: "High",
      done_by: session.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("[ABAC_POLICIES:POST]", err);
    return NextResponse.json({ error: "Failed to create ABAC policy." }, { status: 500 });
  }
}

export async function PUT(request) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  try {
    const body = await request.json();
    const { id, enabled, priority, effect, name, resource, action, subject_match, resource_match, env_match } = body || {};
    if (!id) return NextResponse.json({ error: "Policy id is required." }, { status: 400 });

    const { rows } = await query(`SELECT * FROM abac_policies WHERE id = $1 LIMIT 1`, [id]);
    if (!rows[0]) return NextResponse.json({ error: "Policy not found." }, { status: 404 });
    const prev = rows[0];

    await query(
      `UPDATE abac_policies
       SET name = $2, priority = $3, effect = $4, resource = $5, action = $6,
           subject_match = $7, resource_match = $8, env_match = $9, enabled = $10
       WHERE id = $1`,
      [
        id,
        name !== undefined ? String(name).trim() : prev.name,
        priority !== undefined ? Number(priority) : prev.priority,
        effect || prev.effect,
        resource || prev.resource,
        action || prev.action,
        JSON.stringify(subject_match !== undefined ? subject_match : prev.subject_match),
        JSON.stringify(resource_match !== undefined ? resource_match : prev.resource_match),
        JSON.stringify(env_match !== undefined ? env_match : prev.env_match),
        enabled !== undefined ? Boolean(enabled) : prev.enabled,
      ]
    );

    await bumpUsersPermVersion(query, []);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[ABAC_POLICIES:PUT]", err);
    return NextResponse.json({ error: "Failed to update ABAC policy." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await getSession();
  const auth = await authorize(session, "users:manage_permissions");
  if (!auth.allowed) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Policy id is required." }, { status: 400 });

    await query(`DELETE FROM abac_policies WHERE id = $1`, [id]);
    await bumpUsersPermVersion(query, []);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[ABAC_POLICIES:DELETE]", err);
    return NextResponse.json({ error: "Failed to delete ABAC policy." }, { status: 500 });
  }
}
