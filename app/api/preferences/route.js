import { NextResponse } from "next/server";
import { getSession } from "../../../lib/auth";
import { query } from "../../../lib/db";

const VALID_ACCENTS = new Set(["orange", "blue", "emerald", "amber"]);

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { rows } = await query(
      "SELECT accent_color, compact_mode, daily_focus, pinned_views FROM user_preferences WHERE user_id = $1",
      [session.id]
    );
    const prefs = rows[0] || {
      accent_color: "orange",
      compact_mode: false,
      daily_focus: "",
      pinned_views: [],
    };
    return NextResponse.json({ success: true, preferences: prefs });
  } catch (err) {
    console.error("[PREFERENCES:GET]", err);
    return NextResponse.json({ error: "Failed to load preferences." }, { status: 500 });
  }
}

export async function PUT(request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const accent = VALID_ACCENTS.has(body.accent_color) ? body.accent_color : "orange";
    const compact = Boolean(body.compact_mode);
    const dailyFocus = typeof body.daily_focus === "string" ? body.daily_focus.slice(0, 280) : null;
    const pinnedViews = Array.isArray(body.pinned_views)
      ? body.pinned_views.filter((v) => typeof v === "string").slice(0, 6)
      : [];

    await query(
      `INSERT INTO user_preferences (user_id, accent_color, compact_mode, daily_focus, pinned_views, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         accent_color = EXCLUDED.accent_color,
         compact_mode = EXCLUDED.compact_mode,
         daily_focus = EXCLUDED.daily_focus,
         pinned_views = EXCLUDED.pinned_views,
         updated_at = NOW()`,
      [session.id, accent, compact, dailyFocus, pinnedViews]
    );

    return NextResponse.json({
      success: true,
      preferences: {
        accent_color: accent,
        compact_mode: compact,
        daily_focus: dailyFocus || "",
        pinned_views: pinnedViews,
      },
    });
  } catch (err) {
    console.error("[PREFERENCES:PUT]", err);
    return NextResponse.json({ error: "Failed to save preferences." }, { status: 500 });
  }
}
