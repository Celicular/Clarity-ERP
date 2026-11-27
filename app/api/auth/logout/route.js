import { NextResponse } from "next/server";
import { clearTokenCookie, getSession } from "../../../../lib/auth";
import { withTransaction } from "../../../../lib/db";
import { logAudit } from "../../../../lib/auditlogger";
import { getClientIp } from "../../../../lib/apiHelpers";

export async function POST(request) {
  try {
    const session = await getSession();
    if (session?.id) {
      await withTransaction(async (client) => {
        await client.query(
          "UPDATE user_sessions SET active = FALSE WHERE user_id = $1 AND active = TRUE",
          [session.id]
        );
        await client.query(
          "UPDATE users SET is_logged_in = FALSE, login_ip = NULL, login_device = NULL WHERE id = $1",
          [session.id]
        );
      });
      await logAudit({
        action: "USER_LOGOUT",
        criticality: "Low",
        done_by: session.id,
        done_by_ip: getClientIp(request),
      });
    }
  } catch (err) {
    console.error("[LOGOUT]", err);
  }

  await clearTokenCookie();
  return NextResponse.json({ success: true });
}
