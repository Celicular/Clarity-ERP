import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { google } from "googleapis";
import { query } from "../../../../../lib/db";
import { getClientIp } from "../../../../../lib/apiHelpers";
import { issueUserSession } from "../../../../../lib/authSession";
import { logAudit } from "../../../../../lib/auditlogger";
import { getGoogleConfig } from "../../../../../lib/systemSettings";

function resolveCallbackUri(request, googleCfg) {
  if (googleCfg.redirectUri && !googleCfg.redirectUri.includes("oauthplayground")) {
    return googleCfg.redirectUri;
  }
  const url = new URL(request.url);
  return `${url.origin}/api/auth/google/callback`;
}

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const ip = getClientIp(request);

  try {
    const cookieStore = await cookies();
    const expectedState = cookieStore.get("clarity_oauth_state")?.value;
    cookieStore.set("clarity_oauth_state", "", { maxAge: 0, path: "/" });

    if (!code || !state || !expectedState || state !== expectedState) {
      return NextResponse.redirect(new URL("/login?error=google_state_invalid", request.url));
    }

    const googleCfg = await getGoogleConfig();
    if (!googleCfg.loginEnabled || !googleCfg.clientId || !googleCfg.clientSecret) {
      return NextResponse.redirect(new URL("/login?error=google_disabled", request.url));
    }

    const callbackUri = resolveCallbackUri(request, googleCfg);
    const oauth2Client = new google.auth.OAuth2(
      googleCfg.clientId,
      googleCfg.clientSecret,
      callbackUri
    );

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile?.email || !profile.verified_email) {
      return NextResponse.redirect(new URL("/login?error=google_unverified", request.url));
    }

    const { rows } = await query(
      `SELECT u.*, sr.department AS sub_role_dept, sr.name AS sub_role_name
       FROM users u
       LEFT JOIN user_details ud ON ud.user_id = u.id
       LEFT JOIN sub_roles sr ON sr.id = ud.sub_role_id
       WHERE LOWER(u.email) = LOWER($1) LIMIT 1`,
      [profile.email]
    );

    const user = rows[0];
    if (!user) {
      await logAudit({
        action: `GOOGLE_LOGIN_UNKNOWN_USER: ${profile.email}`,
        criticality: "High",
        done_by: null,
        done_by_ip: ip,
      });
      return NextResponse.redirect(new URL("/login?error=google_no_account", request.url));
    }

    if (user.status === "Inactive") {
      return NextResponse.redirect(new URL("/login?error=account_inactive", request.url));
    }

    const userAgent = request.headers.get("user-agent") || "Google OAuth Device";
    const sessionRes = await issueUserSession(user, {
      ip,
      userAgent,
      auditAction: "USER_LOGIN_GOOGLE",
    });

    if (!sessionRes.ok) {
      return NextResponse.redirect(new URL("/login?error=session_active", request.url));
    }

    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (err) {
    console.error("[GOOGLE_OAUTH_CALLBACK]", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", request.url));
  }
}
