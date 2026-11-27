import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { getUserCapabilities, PERMISSIONS } from "../../../../lib/abac";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const caps = await getUserCapabilities(session);
    return NextResponse.json({
      success: true,
      ...caps,
      catalog: PERMISSIONS,
    });
  } catch (err) {
    console.error("[AUTH:CAPABILITIES]", err);
    return NextResponse.json({ error: "Failed to resolve capabilities." }, { status: 500 });
  }
}
