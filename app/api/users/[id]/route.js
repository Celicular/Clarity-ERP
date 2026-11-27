import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { query, withTransaction } from "../../../../lib/db";
import { authorize, bumpUsersPermVersion } from "../../../../lib/abac";

async function adminOnly(permKey = "users:read") {
  const session = await getSession();
  const auth = await authorize(session, permKey);
  if (!auth.allowed) return { response: auth.response };
  return { session };
}

export async function GET(request, { params }) {
  const guard = await adminOnly("users:read");
  if (guard.response) return guard.response;

  const { id } = await params;

  try {
    const { rows: users } = await query(
      `SELECT u.*, ud.*
       FROM users u
       LEFT JOIN user_details ud ON ud.user_id = u.id
       WHERE u.id = $1`,
      [id]
    );

    if (!users[0]) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const { password: _pw, ...user } = users[0];
    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error("[USERS:GET-ONE]", err);
    return NextResponse.json({ error: "Failed to fetch user." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const guard = await adminOnly("users:manage");
  if (guard.response) return guard.response;

  const { id } = await params;

  try {
    const body = await request.json();
    const { name, email, role, status } = body;

    if (id === guard.session.id && role && role !== "ADMIN") {
      return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 });
    }

    if (role && !["ADMIN", "EMPLOYEE"].includes(role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const sets = [];
    const vals = [];
    let idx = 1;

    if (name) { sets.push(`name = $${idx++}`); vals.push(name); }
    if (email) { sets.push(`email = $${idx++}`); vals.push(email.toLowerCase().trim()); }
    if (role) { sets.push(`role = $${idx++}`); vals.push(role); }
    if (status) { sets.push(`status = $${idx++}`); vals.push(status); }

    if (sets.length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    sets.push(`updated_at = NOW()`);
    if (status === "Inactive") {
      sets.push(`is_logged_in = FALSE`);
    }
    vals.push(id);

    await withTransaction(async (client) => {
      await client.query(`UPDATE users SET ${sets.join(", ")} WHERE id = $${idx}`, vals);
      if (status === "Inactive") {
        await client.query("UPDATE user_sessions SET active = FALSE WHERE user_id = $1 AND active = TRUE", [id]);
      }
    });
    await bumpUsersPermVersion(query, [id]);

    return NextResponse.json({ success: true, message: "User updated." });
  } catch (err) {
    console.error("[USERS:PUT]", err);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const guard = await adminOnly("users:manage");
  if (guard.response) return guard.response;

  const { id } = await params;

  if (id === guard.session.id) {
    return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
  }

  try {
    const { rows } = await query("SELECT id FROM users WHERE id = $1", [id]);
    if (!rows[0]) return NextResponse.json({ error: "User not found." }, { status: 404 });

    await query("DELETE FROM users WHERE id = $1", [id]);
    return NextResponse.json({ success: true, message: "User deleted." });
  } catch (err) {
    console.error("[USERS:DELETE]", err);
    return NextResponse.json({ error: "Failed to delete user." }, { status: 500 });
  }
}
