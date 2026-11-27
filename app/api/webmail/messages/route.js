import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getImapConnection } from "@/lib/imapManager";

export async function GET(request) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const folder = searchParams.get("folder") || "INBOX";

    const connection = await getImapConnection(user);
    const box = await connection.openBox(folder);
    const totalMessages = box.messages.total;

    if (totalMessages === 0) {
      return NextResponse.json({ messages: [], total: 0 });
    }

    const fetchOptions = {
      bodies: ["HEADER"],
      envelope: true,
      markSeen: false,
      struct: true,
    };

    let seq = "1:*";
    if (totalMessages > 50) {
      seq = `${totalMessages - 49}:*`;
    }

    const messages = await connection.search([seq], fetchOptions);
    const parsedMessages = [];

    for (const item of messages.reverse()) {
      const envelope = item.attributes.envelope || {};
      const flags = item.attributes.flags || [];

      const extractAddress = (addrArray) => {
        if (!addrArray || !addrArray.length) return "Unknown Sender";
        const a = addrArray[0];
        return a.name || `${a.mailbox}@${a.host}`;
      };

      parsedMessages.push({
        id: item.attributes.uid,
        subject: envelope.subject || "No Subject",
        from: extractAddress(envelope.from),
        to: extractAddress(envelope.to),
        date: envelope.date || item.attributes.date,
        snippet: "Click to read message...",
        flags,
        isUnread: !flags.includes("\\Seen"),
      });
    }

    return NextResponse.json({ messages: parsedMessages, total: totalMessages });
  } catch (error) {
    console.error("Webmail Messages Error:", error);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}
