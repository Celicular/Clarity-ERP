import { NextResponse } from "next/server";
import { getGoogleConfig } from "../../../../lib/systemSettings";

export async function GET() {
  try {
    const googleCfg = await getGoogleConfig();
    const googleEnabled = Boolean(
      googleCfg.loginEnabled && googleCfg.clientId && googleCfg.clientSecret
    );
    return NextResponse.json({ googleEnabled });
  } catch {
    return NextResponse.json({ googleEnabled: false });
  }
}
