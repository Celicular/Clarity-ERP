import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { encryptSecret, decryptSecret } from "@/lib/crypto";
import { evictImapConnection } from "@/lib/imapManager";
import { getMailConfig } from "@/lib/systemSettings";
import Imap from "imap-simple";
import crypto from "crypto";

async function verifyCredentials(email, password) {
  const mailCfg = await getMailConfig();
  const config = {
    imap: {
      user: email,
      password,
      host: mailCfg.imapHost,
      port: mailCfg.imapPort,
      tls: mailCfg.imapSecure,
      authTimeout: 10000,
    },
  };

  try {
    const connection = await Imap.connect(config);
    connection.end();
    return true;
  } catch (error) {
    console.error("IMAP Auth Error:", error);
    return false;
  }
}

export async function POST(request) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { email, password, storeCredentials } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const isValid = await verifyCredentials(email, password);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webmail credentials or connection failed" }, { status: 401 });
    }

    evictImapConnection(user.id);
    const cookieStore = await cookies();

    if (storeCredentials) {
      const id = "wmc-" + crypto.randomUUID();
      const encryptedPw = encryptSecret(password);
      await pool.query(
        `INSERT INTO webmail_credentials (id, user_id, email, password, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())
         ON CONFLICT (user_id)
         DO UPDATE SET
           email = EXCLUDED.email,
           password = EXCLUDED.password,
           updated_at = NOW()`,
        [id, user.id, email, encryptedPw]
      );
      cookieStore.set("clarity_webmail", "", { maxAge: 0, path: "/" });
    } else {
      await pool.query(`DELETE FROM webmail_credentials WHERE user_id = $1`, [user.id]);
      const encryptedSession = encryptSecret(JSON.stringify({ userId: user.id, email, password }));
      cookieStore.set("clarity_webmail", encryptedSession, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
    }

    return NextResponse.json({ success: true, message: "Logged in successfully" });
  } catch (error) {
    console.error("Webmail Login Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { rows } = await pool.query(`SELECT email FROM webmail_credentials WHERE user_id = $1`, [user.id]);
    if (rows.length > 0) {
      return NextResponse.json({ hasCredentials: true, email: rows[0].email });
    }

    const cookieStore = await cookies();
    const ephemeral = cookieStore.get("clarity_webmail")?.value;
    if (ephemeral) {
      try {
        const parsed = JSON.parse(decryptSecret(ephemeral));
        if (parsed?.userId === user.id && parsed?.email) {
          return NextResponse.json({ hasCredentials: true, email: parsed.email });
        }
      } catch {}
    }

    return NextResponse.json({ hasCredentials: false });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
