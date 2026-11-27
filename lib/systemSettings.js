import { query, withTransaction } from "@/lib/db";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export const SETTING_DEFS = {
  MAIL_SMTP_HOST: { group: "smtp", secret: false, type: "string", defaultValue: "" },
  MAIL_SMTP_PORT: { group: "smtp", secret: false, type: "port", defaultValue: "465" },
  MAIL_SMTP_SECURE: { group: "smtp", secret: false, type: "boolean", defaultValue: "true" },
  MAIL_SMTP_USER: { group: "smtp", secret: false, type: "string", defaultValue: "" },
  MAIL_SMTP_PASS: { group: "smtp", secret: true, type: "string", defaultValue: "" },
  MAIL_FROM_EMAIL: { group: "smtp", secret: false, type: "string", defaultValue: "" },
  MAIL_FROM_NAME: { group: "smtp", secret: false, type: "string", defaultValue: "Clarity CRM" },
  MAIL_IMAP_HOST: { group: "imap", secret: false, type: "string", defaultValue: "" },
  MAIL_IMAP_PORT: { group: "imap", secret: false, type: "port", defaultValue: "993" },
  MAIL_IMAP_SECURE: { group: "imap", secret: false, type: "boolean", defaultValue: "true" },
  GOOGLE_LOGIN_ENABLED: { group: "google", secret: false, type: "boolean", defaultValue: "false" },
  GOOGLE_CLIENT_ID: { group: "google", secret: false, type: "string", defaultValue: "" },
  GOOGLE_CLIENT_SECRET: { group: "google", secret: true, type: "string", defaultValue: "" },
  GOOGLE_REFRESH_TOKEN: { group: "google", secret: true, type: "string", defaultValue: "" },
  GOOGLE_REDIRECT_URI: { group: "google", secret: false, type: "string", defaultValue: "" },
};

const ALLOWED_KEYS = Object.keys(SETTING_DEFS);

const globalForSettings = globalThis;
if (!globalForSettings.claritySettingsState) {
  globalForSettings.claritySettingsState = {
    tableReady: false,
    cacheMap: null,
    cacheTs: 0,
  };
}

export async function ensureSystemSettingsTable() {
  if (globalForSettings.claritySettingsState.tableReady) return;
  await query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '',
      is_secret  BOOLEAN NOT NULL DEFAULT FALSE,
      updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  globalForSettings.claritySettingsState.tableReady = true;
}

export function invalidateSettingsCache() {
  globalForSettings.claritySettingsState.cacheMap = null;
  globalForSettings.claritySettingsState.cacheTs = 0;
}

async function fetchDbSettingsRows() {
  await ensureSystemSettingsTable();
  const now = Date.now();
  const state = globalForSettings.claritySettingsState;
  if (state.cacheMap && now - state.cacheTs < 5000) {
    return state.cacheMap;
  }

  const { rows } = await query(
    `SELECT key, value, is_secret, updated_at FROM system_settings WHERE key = ANY($1::text[])`,
    [ALLOWED_KEYS]
  );

  const map = new Map();
  for (const row of rows) {
    let resolved = row.value || "";
    if (row.is_secret && resolved) {
      try {
        resolved = decryptSecret(resolved);
      } catch {
        resolved = "";
      }
    }
    map.set(row.key, {
      value: resolved,
      isSecret: Boolean(row.is_secret),
      updatedAt: row.updated_at,
    });
  }

  state.cacheMap = map;
  state.cacheTs = now;
  return map;
}

export async function getEffectiveSettingsMap() {
  const dbMap = await fetchDbSettingsRows();
  const resolved = {};

  for (const key of ALLOWED_KEYS) {
    const def = SETTING_DEFS[key];
    const dbEntry = dbMap.get(key);
    if (dbEntry && dbEntry.value !== "") {
      resolved[key] = dbEntry.value;
    } else if (process.env[key] !== undefined && process.env[key] !== "") {
      resolved[key] = process.env[key];
    } else {
      resolved[key] = def.defaultValue;
    }
  }

  return resolved;
}

export async function getMailConfig() {
  const cfg = await getEffectiveSettingsMap();
  return {
    smtpHost: cfg.MAIL_SMTP_HOST || "",
    smtpPort: parseInt(cfg.MAIL_SMTP_PORT || "465", 10),
    smtpSecure: cfg.MAIL_SMTP_SECURE === "true",
    smtpUser: cfg.MAIL_SMTP_USER || "",
    smtpPass: cfg.MAIL_SMTP_PASS || "",
    fromEmail: cfg.MAIL_FROM_EMAIL || cfg.MAIL_SMTP_USER || "",
    fromName: cfg.MAIL_FROM_NAME || "Clarity CRM",
    imapHost: cfg.MAIL_IMAP_HOST || "",
    imapPort: parseInt(cfg.MAIL_IMAP_PORT || "993", 10),
    imapSecure: cfg.MAIL_IMAP_SECURE === "true",
  };
}

export async function getGoogleConfig() {
  const cfg = await getEffectiveSettingsMap();
  return {
    loginEnabled: cfg.GOOGLE_LOGIN_ENABLED === "true",
    clientId: cfg.GOOGLE_CLIENT_ID || "",
    clientSecret: cfg.GOOGLE_CLIENT_SECRET || "",
    refreshToken: cfg.GOOGLE_REFRESH_TOKEN || "",
    redirectUri: cfg.GOOGLE_REDIRECT_URI || "",
  };
}

function maskSecret(val) {
  if (!val) return "";
  if (val.length <= 6) return "••••••";
  return `••••••${val.slice(-4)}`;
}

export async function getAdminSettingsSummary() {
  const dbMap = await fetchDbSettingsRows();
  const summary = {};

  for (const key of ALLOWED_KEYS) {
    const def = SETTING_DEFS[key];
    const dbEntry = dbMap.get(key);
    const envVal = process.env[key];

    let source = "unset";
    let rawValue = def.defaultValue;

    if (dbEntry && dbEntry.value !== "") {
      source = "database";
      rawValue = dbEntry.value;
    } else if (envVal !== undefined && envVal !== "") {
      source = "env";
      rawValue = envVal;
    }

    summary[key] = {
      key,
      group: def.group,
      isSecret: def.secret,
      source,
      hasValue: Boolean(rawValue),
      value: def.secret ? "" : rawValue,
      maskedValue: def.secret ? maskSecret(rawValue) : rawValue,
      updatedAt: dbEntry?.updatedAt || null,
    };
  }

  return summary;
}

export async function saveAdminSettings(updates, resetKeys = [], adminUserId) {
  await ensureSystemSettingsTable();

  const normalizedUpdates = [];
  for (const [key, rawVal] of Object.entries(updates || {})) {
    const def = SETTING_DEFS[key];
    if (!def) continue;

    let cleanVal = rawVal === undefined || rawVal === null ? "" : String(rawVal).trim();

    if (def.type === "port" && cleanVal !== "") {
      const portNum = Number(cleanVal);
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        throw new Error(`Invalid port value for ${key}`);
      }
      cleanVal = String(portNum);
    }

    if (def.type === "boolean") {
      cleanVal = cleanVal === "true" || cleanVal === "1" ? "true" : "false";
    }

    if (def.secret && cleanVal === "") {
      continue;
    }

    const storedVal = def.secret ? encryptSecret(cleanVal) : cleanVal;
    normalizedUpdates.push({ key, storedVal, isSecret: def.secret });
  }

  const validResets = (Array.isArray(resetKeys) ? resetKeys : []).filter((k) => Boolean(SETTING_DEFS[k]));

  await withTransaction(async (client) => {
    if (validResets.length > 0) {
      await client.query(`DELETE FROM system_settings WHERE key = ANY($1::text[])`, [validResets]);
    }

    for (const item of normalizedUpdates) {
      await client.query(
        `INSERT INTO system_settings (key, value, is_secret, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (key)
         DO UPDATE SET
           value = EXCLUDED.value,
           is_secret = EXCLUDED.is_secret,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()`,
        [item.key, item.storedVal, item.isSecret, adminUserId]
      );
    }
  });

  invalidateSettingsCache();
  return {
    updatedKeys: normalizedUpdates.map((u) => u.key),
    resetKeys: validResets,
  };
}
