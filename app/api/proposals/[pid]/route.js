import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../lib/auth";
import { query, withTransaction } from "../../../../lib/db";

export async function GET(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { pid } = await params;
  const { rows: [p] } = await query(
    "SELECT p.*, u.name AS created_by_name FROM proposals p JOIN users u ON u.id = p.created_by WHERE p.id = $1",
    [pid]
  );
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { rows: items } = await query(
    "SELECT * FROM proposal_items WHERE proposal_id = $1 ORDER BY sort_order",
    [pid]
  );
  return NextResponse.json({ success: true, proposal: { ...p, items } });
}

export async function PUT(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { pid } = await params;

  try {
    const { title, items = [], discount_pct = 0, validity_date, notes } = await req.json();
    const safeDiscount = Math.min(Math.max(Number(discount_pct) || 0, 0), 100);
    const cleanItems = Array.isArray(items) ? items : [];

    const result = await withTransaction(async (client) => {
      const { rows: [orig] } = await client.query("SELECT * FROM proposals WHERE id = $1", [pid]);
      if (!orig) return { error: "Not found", status: 404 };
      if (orig.status === "accepted") {
        return { error: "Accepted proposals are locked and cannot be edited.", status: 409 };
      }

      const { rows: [vRow] } = await client.query(
        "SELECT COALESCE(MAX(version), 0) + 1 AS next FROM proposals WHERE lead_id = $1",
        [orig.lead_id]
      );
      const newPid = randomUUID();
      const version = vRow.next;
      const subtotal = cleanItems.reduce(
        (s, it) => s + Math.max(0, Number(it.qty || 0)) * Math.max(0, Number(it.unit_price || 0)),
        0
      );
      const total = subtotal * (1 - safeDiscount / 100);

      await client.query(
        `INSERT INTO proposals (id, lead_id, created_by, version, title, validity_date, notes, discount_pct, subtotal, total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          newPid, orig.lead_id, session.id, version,
          title || orig.title, validity_date || orig.validity_date,
          notes || null, safeDiscount, subtotal, total,
        ]
      );

      for (let i = 0; i < cleanItems.length; i++) {
        const it = cleanItems[i];
        const qty = Math.max(0, Number(it.qty || 0));
        const unitPrice = Math.max(0, Number(it.unit_price || 0));
        await client.query(
          `INSERT INTO proposal_items (id, proposal_id, description, qty, unit_price, amount, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [randomUUID(), newPid, it.description || "", qty, unitPrice, qty * unitPrice, i]
        );
      }

      await client.query(
        `INSERT INTO lead_activity (id, lead_id, actor_id, event_type, payload)
         VALUES ($1,$2,$3,'proposal_updated',$4)`,
        [randomUUID(), orig.lead_id, session.id, JSON.stringify({ pid: newPid, version, total })]
      );

      return { success: true, id: newPid, version };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
