import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { query } from "../../../../lib/db";
import { isAdmin, isDept } from "../../../../lib/apiHelpers";

export async function GET(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session) && !isDept(session, "Finance")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { iid } = await params;
  const { rows: [inv] } = await query(
    "SELECT i.*, u.name AS created_by_name FROM invoices i JOIN users u ON u.id = i.created_by WHERE i.id = $1",
    [iid]
  );
  if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { rows: items } = await query(
    "SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY sort_order",
    [iid]
  );
  const { rows: payments } = await query(
    "SELECT p.*, u.name AS created_by_name FROM payments p JOIN users u ON u.id = p.created_by WHERE p.invoice_id = $1 ORDER BY p.paid_at DESC",
    [iid]
  );
  const paid_amount = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  return NextResponse.json({ success: true, invoice: { ...inv, paid_amount, items, payments } });
}

export async function PUT(req, { params }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isAdmin(session) && !isDept(session, "Finance")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { iid } = await params;
  const { status, due_date, notes } = await req.json();
  const VALID = ["draft", "sent", "partial", "paid", "cancelled"];
  if (status && !VALID.includes(status)) {
    return NextResponse.json({ error: "Invalid invoice status." }, { status: 400 });
  }

  await query(
    "UPDATE invoices SET status = COALESCE($1, status), due_date = COALESCE($2, due_date), notes = COALESCE($3, notes), updated_at = NOW() WHERE id = $4",
    [status || null, due_date || null, notes ?? null, iid]
  );
  return NextResponse.json({ success: true });
}
