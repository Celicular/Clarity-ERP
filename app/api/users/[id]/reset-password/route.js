import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSession } from "../../../../../lib/auth";
import { withTransaction } from "../../../../../lib/db";
import { authorize } from "../../../../../lib/abac";

export async function POST(request, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "users:reset_password");
  if (!auth.allowed) return auth.response;

  const { id } = await params;

  try {
    const { newPassword } = await request.json();

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET
          password = $1,
          first_login = TRUE,
          is_logged_in = FALSE,
          updated_at = NOW()
         WHERE id = $2`,
        [hashed, id]
      );
      await client.query(
        "UPDATE user_sessions SET active = FALSE WHERE user_id = $1 AND active = TRUE",
        [id]
      );
    });

    return NextResponse.json({
      success: true,
      message: "Password reset. Active sessions revoked; user will re-onboard on next login.",
    });
  } catch (err) {
    console.error("[USERS:RESET-PASSWORD]", err);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
