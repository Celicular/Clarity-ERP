import { randomUUID } from "crypto";
import { query, withTransaction } from "@/lib/db";
import { signToken, setTokenCookie } from "@/lib/auth";
import { logAudit } from "@/lib/auditlogger";

export async function issueUserSession(user, { ip, userAgent, auditAction = "USER_LOGIN" }) {
  await query(
    "UPDATE user_sessions SET active = FALSE WHERE user_id = $1 AND active = TRUE AND expires_at <= NOW()",
    [user.id]
  ).catch(() => {});

  const { rows: activeSessions } = await query(
    "SELECT id FROM user_sessions WHERE user_id = $1 AND active = TRUE AND expires_at > NOW() LIMIT 1",
    [user.id]
  ).catch(() => ({ rows: [] }));

  if (activeSessions.length > 0) {
    return {
      ok: false,
      status: 403,
      error: "This account is already logged in on another device. Please log out there first.",
    };
  }

  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO user_sessions (id, user_id, ip, user_agent, active, expires_at)
       VALUES ($1, $2, $3, $4, TRUE, $5)`,
      [jti, user.id, ip, userAgent, expiresAt]
    );
    await client.query(
      `UPDATE users
       SET last_login = NOW(),
           updated_at = NOW(),
           is_logged_in = TRUE,
           login_ip = $2,
           login_device = $3
       WHERE id = $1`,
      [user.id, ip, userAgent]
    );
  });

  const token = await signToken({
    jti,
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    first_login: user.first_login,
    profile_completed: user.profile_completed,
    sub_role_dept: user.sub_role_dept || null,
    sub_role_name: user.sub_role_name || null,
  });

  await setTokenCookie(token);
  await logAudit({ action: auditAction, criticality: "Low", done_by: user.id, done_by_ip: ip });

  return { ok: true };
}
