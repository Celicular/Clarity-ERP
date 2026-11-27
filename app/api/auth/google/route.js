import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { google } from "googleapis";
import { getGoogleConfig } from "../../../../lib/systemSettings";

function resolveCallbackUri(request, googleCfg) {
  if (googleCfg.redirectUri && !googleCfg.redirectUri.includes("oauthplayground")) {
    return googleCfg.redirectUri;
  }
  const url = new URL(request.url);
  return `${url.origin}/api/auth/google/callback`;
}

export async function GET(request) {
  try {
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

    const state = randomBytes(24).toString("hex");
    const cookieStore = await cookies();
    cookieStore.set("clarity_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      prompt: "select_account",
    });

    return NextResponse.redirect(authUrl);
  } catch (err) {
    console.error("[GOOGLE_OAUTH_START]", err);
    return NextResponse.redirect(new URL("/login?error=google_init_failed", request.url));
  }
}
