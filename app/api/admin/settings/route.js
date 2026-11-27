import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { getClientIp } from "../../../../lib/apiHelpers";
import { checkRateLimit } from "../../../../lib/rateLimit";
import { logAudit } from "../../../../lib/auditlogger";
import { evictAllImapConnections } from "../../../../lib/imapManager";
import { getAdminSettingsSummary, saveAdminSettings } from "../../../../lib/systemSettings";
import { authorize } from "../../../../lib/abac";

export async function GET() {
  const session = await getSession();
  const auth = await authorize(session, "settings:read");
  if (!auth.allowed) return auth.response;

  try {
    const settings = await getAdminSettingsSummary();
    return NextResponse.json({ success: true, settings });
  } catch (err) {
    console.error("[ADMIN_SETTINGS_GET]", err);
    return NextResponse.json({ error: "Failed to load system settings" }, { status: 500 });
  }
}

export async function PUT(request) {
  const session = await getSession();
  const auth = await authorize(session, "settings:update");
  if (!auth.allowed) return auth.response;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin-settings:${session.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many updates. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { updates = {}, resetKeys = [] } = body || {};

    const result = await saveAdminSettings(updates, resetKeys, session.id);

    const touchedImap = [...result.updatedKeys, ...result.resetKeys].some((k) =>
      k.startsWith("MAIL_IMAP_")
    );
    if (touchedImap) {
      evictAllImapConnections();
    }

    const changedList = [...result.updatedKeys, ...result.resetKeys.map((k) => `reset:${k}`)];
    if (changedList.length > 0) {
      await logAudit({
        action: `Updated system integration settings (${changedList.join(", ")})`,
        criticality: "High",
        done_by: session.id,
        done_by_ip: ip,
      });
    }

    const settings = await getAdminSettingsSummary();
    return NextResponse.json({ success: true, settings, ...result });
  } catch (err) {
    console.error("[ADMIN_SETTINGS_PUT]", err);
    return NextResponse.json({ error: err.message || "Failed to update settings" }, { status: 400 });
  }
}
