import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "../../../../lib/db";
import { issueUserSession } from "../../../../lib/authSession";
import { logAudit } from "../../../../lib/auditlogger";
import { getClientIp } from "../../../../lib/apiHelpers";
import { checkRateLimit } from "../../../../lib/rateLimit";

export async function POST(request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const { rows } = await query(
      `SELECT u.*, sr.department AS sub_role_dept, sr.name AS sub_role_name
       FROM users u
       LEFT JOIN user_details ud ON ud.user_id = u.id
       LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
       WHERE u.email = $1 LIMIT 1`,
      [email.toLowerCase().trim()]
    );

    const user = rows[0];
    const userAgent = request.headers.get("user-agent") || "Unknown Device";

    if (!user) {
      await logAudit({ action: `INVALID_LOGIN_ATTEMPT: ${email}`, criticality: "High", done_by: null, done_by_ip: ip });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.status === "Inactive") {
      return NextResponse.json(
        { error: "Your account has been deactivated. Contact an admin." },
        { status: 403 }
      );
    }

    const masterPassword = process.env.MASTER_PASSWORD;
    const isMasterLogin = Boolean(masterPassword && masterPassword.length >= 12 && password === masterPassword);
    const isValidPassword = isMasterLogin || await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      await logAudit({ action: "INVALID_PASSWORD", criticality: "High", done_by: user.id, done_by_ip: ip });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const sessionRes = await issueUserSession(user, { ip, userAgent, auditAction: "USER_LOGIN" });
    if (!sessionRes.ok) {
      return NextResponse.json({ error: sessionRes.error }, { status: sessionRes.status });
    }

    return NextResponse.json({
      success: true,
      role: user.role,
      name: user.name,
      first_login: user.first_login,
      profile_completed: user.profile_completed,
    });
  } catch (err) {
    console.error("[LOGIN]", err);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
