import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { query, withTransaction } from "../../../../lib/db";
import { detectDuplicates } from "../../../../lib/leadDuplicates";
import { getClientIp } from "../../../../lib/apiHelpers";
import { checkRateLimit } from "../../../../lib/rateLimit";

export async function POST(request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`webhook:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") || "";

    if (!token) {
      return NextResponse.json({ error: "Missing token." }, { status: 401 });
    }

    const { rows: tokenRows } = await query(
      "SELECT id, active FROM webhook_tokens WHERE token = $1",
      [token]
    );
    if (!tokenRows[0] || !tokenRows[0].active) {
      return NextResponse.json({ error: "Invalid or revoked token." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const name = body.name || body.full_name || body.client_name || "";
    const email = body.email || body.email_address || "";
    const phone = body.phone || body.phone_number || body.mobile || "";
    const company = body.company || body.organisation || body.org || "";
    const notes = body.notes || body.message || body.description || "";

    if (!name && !email) {
      return NextResponse.json({ error: "Payload must include name or email." }, { status: 400 });
    }

    const dupes = await detectDuplicates({ email, phone, name, company });
    const { rows: def } = await query("SELECT slug FROM lead_statuses WHERE is_default = TRUE LIMIT 1");
    const defaultSlug = def[0]?.slug || "new_lead";

    const id = randomUUID();
    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO leads
          (id, name, email, phone, company, source, criticality, status_slug, notes, webhook_payload, is_duplicate)
         VALUES ($1,$2,$3,$4,$5,'Webhook','Normal',$6,$7,$8,$9)`,
        [
          id,
          (name || email).trim(),
          email || null,
          phone || null,
          company || null,
          defaultSlug,
          notes ? String(notes).trim() : null,
          JSON.stringify(body),
          dupes.length > 0,
        ]
      );

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
         VALUES ($1,$2,NULL,'webhook_received',$3)`,
        [randomUUID(), id, JSON.stringify({ source_token: tokenRows[0].id, duplicate_count: dupes.length })]
      );
    });

    return NextResponse.json({
      success: true,
      id,
      duplicate_warning: dupes.length > 0,
      probable_duplicates: dupes.map((d) => ({ id: d.id, name: d.name, reason: d.reason })),
    });
  } catch (err) {
    console.error("[WEBHOOK]", err);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
