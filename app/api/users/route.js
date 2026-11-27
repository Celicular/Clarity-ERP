/**
 * app/api/users/route.js
 * Admin-only User Management API
 *
 * GET  /api/users              → list all users (with optional ?role=&status=&search=)
 * POST /api/users              → create a new user
 */

import { NextResponse }  from "next/server";
import { randomUUID }    from "crypto";
import bcrypt            from "bcryptjs";
import { getSession }    from "../../../lib/auth";
import { query }         from "../../../lib/db";
import { authorize }     from "../../../lib/abac";

async function adminOnly(permKey = "users:read") {
  const session = await getSession();
  const auth = await authorize(session, permKey);
  if (!auth.allowed) {
    return { error: auth.response ? undefined : "Forbidden", response: auth.response };
  }
  return { session };
}

/* ─────────────────────────────────────────────────────────
   GET /api/users — List users
───────────────────────────────────────────────────────── */
export async function GET(request) {
  const guard = await adminOnly("users:read");
  if (guard.response) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const role    = searchParams.get("role")   || "";
    const status  = searchParams.get("status") || "";
    const search  = searchParams.get("search") || "";

    let sql = `
      SELECT
        u.id, u.name, u.email, u.role, u.status,
        u.first_login, u.profile_completed, u.last_login, u.created_at,
        ud.department, ud.designation, ud.phone_number, ud.employee_type,
        ud.check_in_time, ud.check_out_time,
        ud.sub_role_id,
        sr.name     AS sub_role_name,
        ud.sub_sub_role_id,
        ssr.name    AS sub_sub_role_name,
        ud.role_template_id,
        rt.name     AS role_template_name,
        (
          SELECT COUNT(*)::int FROM user_permission_overrides upo
          WHERE upo.user_id = u.id AND (upo.expires_at IS NULL OR upo.expires_at > NOW())
        ) AS override_count
      FROM users u
      LEFT JOIN user_details    ud  ON ud.user_id     = u.id
      LEFT JOIN role_templates  rt  ON rt.id          = ud.role_template_id
      LEFT JOIN sub_roles       sr  ON sr.id          = ud.sub_role_id
      LEFT JOIN sub_sub_roles   ssr ON ssr.id         = ud.sub_sub_role_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (role) {
      sql += ` AND u.role = $${idx++}`;
      params.push(role);
    }
    if (status) {
      sql += ` AND u.status = $${idx++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (u.name ILIKE $${idx} OR u.email ILIKE $${idx})`;
      params.push(`%${search}%`);
      idx++;
    }

    sql += " ORDER BY u.created_at DESC";

    const { rows } = await query(sql, params);
    return NextResponse.json({ success: true, users: rows });

  } catch (err) {
    console.error("[USERS:GET]", err);
    return NextResponse.json({ error: "Failed to fetch users." }, { status: 500 });
  }
}

/* ─────────────────────────────────────────────────────────
   POST /api/users — Create user
───────────────────────────────────────────────────────── */
export async function POST(request) {
  const guard = await adminOnly("users:manage");
  if (guard.response) return guard.response;

  try {
    const { name, email, password, role = "EMPLOYEE" } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required." }, { status: 400 });
    }

    if (!["ADMIN", "EMPLOYEE"].includes(role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    // Check email uniqueness
    const { rows: existing } = await query("SELECT id FROM users WHERE email = $1", [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 10);
    const id     = randomUUID();

    await query(`
      INSERT INTO users (id, name, email, password, role, status, first_login, profile_completed, created_by)
      VALUES ($1, $2, $3, $4, $5, 'Active', TRUE, FALSE, $6)
    `, [id, name, email.toLowerCase().trim(), hashed, role, guard.session.id]);

    return NextResponse.json({ success: true, message: "User created.", id });

  } catch (err) {
    console.error("[USERS:POST]", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
