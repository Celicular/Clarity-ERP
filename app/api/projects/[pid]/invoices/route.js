import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { query, withTransaction } from "../../../../../lib/db";
import { authorize } from "../../../../../lib/abac";

export async function GET(req, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "finance:invoices_read");
  if (!auth.allowed) return auth.response;

  const { pid } = await params;
  const { rows } = await query(
    `SELECT i.*, u.name AS created_by_name,
      COALESCE((SELECT SUM(amount) FROM payments WHERE invoice_id = i.id), 0) AS paid_amount
     FROM invoices i JOIN users u ON u.id = i.created_by
     WHERE i.project_id = $1 ORDER BY i.created_at DESC`,
    [pid]
  );
  return NextResponse.json({ success: true, invoices: rows });
}

export async function POST(req, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "finance:invoices_create");
  if (!auth.allowed) return auth.response;

  const { pid } = await params;
  try {
    const { items = [], tax_pct = 0, discount_pct = 0, due_date, notes } = await req.json();
    const cleanItems = Array.isArray(items) ? items : [];
    const safeTax = Math.min(Math.max(Number(tax_pct) || 0, 0), 100);
    const safeDisc = Math.min(Math.max(Number(discount_pct) || 0, 0), 100);

    const result = await withTransaction(async (client) => {
      const { rows: [cnt] } = await client.query(
        "SELECT COUNT(*)::int AS n FROM invoices WHERE project_id = $1",
        [pid]
      );
      const invoice_number = `INV-${Date.now().toString().slice(-6)}-${(cnt.n + 1).toString().padStart(3, "0")}`;

      const subtotal = cleanItems.reduce(
        (s, it) => s + Math.max(0, Number(it.qty || 1)) * Math.max(0, Number(it.unit_price || 0)),
        0
      );
      const total = subtotal * (1 + safeTax / 100) * (1 - safeDisc / 100);
      const iid = randomUUID();

      await client.query(
        `INSERT INTO invoices (id, project_id, created_by, invoice_number, subtotal, tax_pct, discount_pct, total, due_date, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [iid, pid, session.id, invoice_number, subtotal, safeTax, safeDisc, total, due_date || null, notes || null]
      );

      for (let i = 0; i < cleanItems.length; i++) {
        const it = cleanItems[i];
        const qty = Math.max(0, Number(it.qty || 1));
        const price = Math.max(0, Number(it.unit_price || 0));
        await client.query(
          `INSERT INTO invoice_items (id, invoice_id, description, qty, unit_price, amount, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [randomUUID(), iid, it.description || "", qty, price, qty * price, i]
        );
      }

      return { success: true, id: iid, invoice_number };
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
