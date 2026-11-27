import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "../../../../../lib/auth";
import { query, withTransaction } from "../../../../../lib/db";
import { authorize } from "../../../../../lib/abac";

export async function GET(req, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "finance:invoices_read");
  if (!auth.allowed) return auth.response;

  const { iid } = await params;
  const { rows } = await query(
    "SELECT p.*, u.name AS created_by_name FROM payments p JOIN users u ON u.id = p.created_by WHERE p.invoice_id = $1 ORDER BY p.paid_at DESC",
    [iid]
  );
  return NextResponse.json({ success: true, payments: rows });
}

export async function POST(req, { params }) {
  const session = await getSession();
  const auth = await authorize(session, "finance:payments_record");
  if (!auth.allowed) return auth.response;

  const { iid } = await params;
  try {
    const { amount, method = "bank_transfer", reference, paid_at, notes } = await req.json();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0 || !paid_at) {
      return NextResponse.json({ error: "Positive amount and payment date are required." }, { status: 400 });
    }

    const result = await withTransaction(async (client) => {
      const { rows: [inv] } = await client.query(
        "SELECT project_id, total, status FROM invoices WHERE id = $1 FOR UPDATE",
        [iid]
      );
      if (!inv) return { error: "Invoice not found.", status: 404 };
      if (inv.status === "cancelled") {
        return { error: "Cannot record payment on a cancelled invoice.", status: 409 };
      }

      const pid = randomUUID();
      await client.query(
        `INSERT INTO payments (id, invoice_id, project_id, amount, method, reference, paid_at, notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [pid, iid, inv.project_id, numericAmount, method, reference || null, paid_at, notes || null, session.id]
      );

      const { rows: [totals] } = await client.query(
        "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE invoice_id = $1",
        [iid]
      );
      const paidTotal = Number(totals.paid);
      const status = paidTotal >= Number(inv.total) ? "paid" : paidTotal > 0 ? "partial" : "sent";
      await client.query("UPDATE invoices SET status = $1, updated_at = NOW() WHERE id = $2", [status, iid]);

      return { success: true, id: pid, new_status: status };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
