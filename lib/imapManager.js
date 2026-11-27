import Imap from "imap-simple";
import { cookies } from "next/headers";
import { pool } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { getMailConfig } from "@/lib/systemSettings";

const globalForImap = globalThis;
if (!globalForImap.imapClients) {
  globalForImap.imapClients = new Map();
}

export async function getWebmailCredentials(userId) {
  const { rows } = await pool.query(
    `SELECT email, password FROM webmail_credentials WHERE user_id = $1`,
    [userId]
  );
  if (rows.length > 0) {
    return {
      email: rows[0].email,
      password: decryptSecret(rows[0].password),
    };
  }

  const cookieStore = await cookies();
  const ephemeral = cookieStore.get("clarity_webmail")?.value;
  if (ephemeral) {
    try {
      const parsed = JSON.parse(decryptSecret(ephemeral));
      if (parsed?.userId === userId && parsed?.email && parsed?.password) {
        return { email: parsed.email, password: parsed.password };
      }
    } catch {}
  }

  throw new Error("No webmail credentials found");
}

export function evictImapConnection(userId) {
  const existing = globalForImap.imapClients.get(userId);
  if (existing) {
    try {
      existing.end();
    } catch {}
    globalForImap.imapClients.delete(userId);
  }
}

export function evictAllImapConnections() {
  for (const [, conn] of globalForImap.imapClients.entries()) {
    try {
      conn.end();
    } catch {}
  }
  globalForImap.imapClients.clear();
}

export async function getImapConnection(user) {
  const existingConnection = globalForImap.imapClients.get(user.id);
  if (existingConnection?.imap && existingConnection.imap.state !== "disconnected") {
    if (existingConnection.imap.state === "authenticated" || existingConnection.imap.state === "connected") {
      return existingConnection;
    }
  }

  const creds = await getWebmailCredentials(user.id);
  const mailCfg = await getMailConfig();

  const config = {
    imap: {
      user: creds.email,
      password: creds.password,
      host: mailCfg.imapHost,
      port: mailCfg.imapPort,
      tls: mailCfg.imapSecure,
      authTimeout: 10000,
    },
  };

  const connection = await Imap.connect(config);

  connection.imap.on("end", () => {
    globalForImap.imapClients.delete(user.id);
  });
  connection.imap.on("error", () => {
    globalForImap.imapClients.delete(user.id);
  });
  connection.imap.on("close", () => {
    globalForImap.imapClients.delete(user.id);
  });

  globalForImap.imapClients.set(user.id, connection);
  return connection;
}
