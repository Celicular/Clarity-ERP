import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import Imap from "imap-simple";
import { google } from "googleapis";
import { getSession } from "../../../../../lib/auth";
import { getEffectiveSettingsMap } from "../../../../../lib/systemSettings";
import { authorize } from "../../../../../lib/abac";

export async function POST(request) {
  const session = await getSession();
  const auth = await authorize(session, "settings:update");
  if (!auth.allowed) return auth.response;

  try {
    const body = await request.json();
    const { target, overrides = {} } = body || {};
    const effective = await getEffectiveSettingsMap();

    const pick = (key) => {
      const v = overrides[key];
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        return String(v).trim();
      }
      return effective[key] || "";
    };

    if (target === "smtp") {
      const host = pick("MAIL_SMTP_HOST");
      const port = parseInt(pick("MAIL_SMTP_PORT") || "465", 10);
      const secure = pick("MAIL_SMTP_SECURE") === "true";
      const user = pick("MAIL_SMTP_USER");
      const pass = pick("MAIL_SMTP_PASS");

      if (!host) {
        return NextResponse.json({ error: "SMTP host is required to test connection." }, { status: 400 });
      }

      const transportConfig = {
        host,
        port,
        secure,
        connectionTimeout: 8000,
      };
      if (user && pass) {
        transportConfig.auth = { user, pass };
      }

      const transporter = nodemailer.createTransport(transportConfig);
      await transporter.verify();

      return NextResponse.json({
        success: true,
        message: user && pass
          ? `SMTP authenticated and verified (${host}:${port}, TLS=${secure}).`
          : `SMTP server reachable at ${host}:${port} (TLS=${secure}).`,
      });
    }

    if (target === "imap") {
      const host = pick("MAIL_IMAP_HOST");
      const port = parseInt(pick("MAIL_IMAP_PORT") || "993", 10);
      const tls = pick("MAIL_IMAP_SECURE") === "true";
      const user = overrides.testEmail || pick("MAIL_SMTP_USER");
      const password = overrides.testPassword || pick("MAIL_SMTP_PASS");

      if (!host || !user || !password) {
        return NextResponse.json(
          { error: "IMAP host, test email, and password are required to verify IMAP login." },
          { status: 400 }
        );
      }

      const conn = await Imap.connect({
        imap: { host, port, tls, user, password, authTimeout: 8000 },
      });
      conn.end();

      return NextResponse.json({
        success: true,
        message: `IMAP login verified at ${host}:${port}.`,
      });
    }

    if (target === "google") {
      const clientId = pick("GOOGLE_CLIENT_ID");
      const clientSecret = pick("GOOGLE_CLIENT_SECRET");
      const refreshToken = pick("GOOGLE_REFRESH_TOKEN");
      const redirectUri = pick("GOOGLE_REDIRECT_URI") || "https://developers.google.com/oauthplayground";

      if (!clientId || !clientSecret) {
        return NextResponse.json(
          { error: "Google Client ID and Client Secret are required." },
          { status: 400 }
        );
      }

      if (!refreshToken) {
        return NextResponse.json({
          success: true,
          message: "Google Client ID & Secret present (Refresh Token not provided; Google Sign-In OAuth can operate without Refresh Token).",
        });
      }

      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
      oauth2Client.setCredentials({ refresh_token: refreshToken });
      const tokenRes = await oauth2Client.getAccessToken();

      if (!tokenRes?.token) {
        return NextResponse.json({ error: "Google OAuth did not yield an access token." }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: "Google OAuth credentials verified (access token refreshed cleanly).",
      });
    }

    return NextResponse.json({ error: "Unsupported test target" }, { status: 400 });
  } catch (err) {
    console.error("[ADMIN_SETTINGS_TEST]", err);
    return NextResponse.json({ error: err.message || "Verification failed" }, { status: 400 });
  }
}
