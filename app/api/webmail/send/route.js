import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getWebmailCredentials } from "@/lib/imapManager";
import { getMailConfig } from "@/lib/systemSettings";
import nodemailer from "nodemailer";
import { logAudit } from "@/lib/auditlogger";
import { getClientIp } from "@/lib/apiHelpers";

export async function POST(request) {
  try {
    const user = await getSession();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { to, subject, text, html, attachments } = body;

    if (!to || (!text && !html)) {
      return NextResponse.json({ error: "Missing required fields (to, text/html)" }, { status: 400 });
    }

    const recipients = to.split(",").map((e) => e.trim()).filter(Boolean);

    for (const email of recipients) {
      const id = "con-" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
      await pool.query(
        `INSERT INTO webmail_contacts (id, user_id, email, last_used)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (user_id, email)
         DO UPDATE SET last_used = NOW()`,
        [id, user.id, email]
      );
    }

    let creds;
    try {
      creds = await getWebmailCredentials(user.id);
    } catch {
      return NextResponse.json({ error: "No webmail credentials found" }, { status: 404 });
    }

    const mailCfg = await getMailConfig();

    const transporter = nodemailer.createTransport({
      host: mailCfg.smtpHost,
      port: mailCfg.smtpPort,
      secure: mailCfg.smtpSecure,
      auth: {
        user: creds.email,
        pass: creds.password,
      },
    });

    let mailAttachments = [];
    if (attachments && Array.isArray(attachments)) {
      mailAttachments = attachments.map((att) => {
        let base64Data = att.content || "";
        if (base64Data.includes("base64,")) {
          base64Data = base64Data.split("base64,")[1];
        }
        return {
          filename: att.filename,
          content: Buffer.from(base64Data, "base64"),
          contentType: att.contentType,
        };
      });
    }

    const info = await transporter.sendMail({
      from: `"${user.name}" <${creds.email}>`,
      to: recipients.join(", "),
      subject: subject || "No Subject",
      text,
      html,
      attachments: mailAttachments,
    });

    await logAudit({
      action: `Sent email to ${to} (Subject: ${subject || "No Subject"})`,
      criticality: "Medium",
      done_by: user.id,
      done_by_ip: getClientIp(request),
    });

    return NextResponse.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error("Webmail Send Error:", error);
    return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
  }
}
