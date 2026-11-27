import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getSession } from "../../../../lib/auth";
import { getGoogleConfig } from "../../../../lib/systemSettings";
import { authorize } from "../../../../lib/abac";

export async function POST(request) {
  const session = await getSession();
  const auth = await authorize(session, "meetings:generate_link");
  if (!auth.allowed) return auth.response;

  const googleCfg = await getGoogleConfig();

  if (!googleCfg.clientId || !googleCfg.clientSecret || !googleCfg.refreshToken) {
    return NextResponse.json(
      {
        error: "Google API credentials are not configured. Set Client ID, Client Secret, and Refresh Token in Admin Settings.",
      },
      { status: 500 }
    );
  }

  try {
    const { title, description, scheduledAt, durationMin } = await request.json();

    if (!title || !scheduledAt) {
      return NextResponse.json({ error: "Meeting title and scheduled time are required to generate a link." }, { status: 400 });
    }

    const oauth2Client = new google.auth.OAuth2(
      googleCfg.clientId,
      googleCfg.clientSecret,
      googleCfg.redirectUri || "https://developers.google.com/oauthplayground"
    );
    oauth2Client.setCredentials({ refresh_token: googleCfg.refreshToken });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    const startDate = new Date(scheduledAt);
    const endDate = new Date(startDate.getTime() + parseInt(durationMin || 60, 10) * 60000);

    const event = {
      summary: title,
      description: description || "Scheduled via Clarity CRM",
      start: { dateTime: startDate.toISOString() },
      end: { dateTime: endDate.toISOString() },
      conferenceData: {
        createRequest: {
          requestId: `meet_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    };

    const response = await calendar.events.insert({
      calendarId: "primary",
      conferenceDataVersion: 1,
      requestBody: event,
    });

    const googleEvent = response.data;
    const hangoutLink = googleEvent.hangoutLink;

    if (!hangoutLink) {
      throw new Error("Google API did not return a hangoutLink. Ensure Google Meet is enabled for the account.");
    }

    return NextResponse.json({
      success: true,
      hangoutLink,
      eventId: googleEvent.id,
    });
  } catch (err) {
    console.error("[GMEET:GENERATE]", err);
    const errorMsg = err.errors ? err.errors[0].message : err.message;
    return NextResponse.json({ error: `Google API Error: ${errorMsg}` }, { status: 500 });
  }
}
