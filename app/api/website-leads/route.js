import { pool } from "@/lib/db";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/apiHelpers";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`website-leads:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions. Please wait a moment." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const { name, company, email, phone, requirement, people, budget } = body;

    if (!name?.trim() || !email?.trim()) {
      return NextResponse.json(
        { error: "Name and email are required fields." },
        { status: 400 }
      );
    }

    const queryText = `
      INSERT INTO website_leads (name, company, email, phone, requirement, people, budget)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id;
    `;
    const values = [
      name.trim(),
      company?.trim() || null,
      email.trim().toLowerCase(),
      phone?.trim() || null,
      requirement?.trim() || null,
      people ? parseInt(people, 10) || null : null,
      budget?.trim() || null,
    ];

    const result = await pool.query(queryText, values);

    return NextResponse.json(
      { success: true, leadId: result.rows[0].id },
      { status: 201 }
    );
  } catch (err) {
    console.error("[website_leads POST] Error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
