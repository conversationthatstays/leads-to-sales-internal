import { ROLE_LABELS } from "@/lib/constants";
import type { AppRole } from "@/types/database";

export interface SendInviteEmailParams {
  email: string;
  fullName: string;
  role: AppRole;
  password?: string | null;
  invitedByName?: string | null;
}

export interface EmailSendResult {
  success: boolean;
  provider: "resend" | "smtp" | "console" | "none";
  messageId?: string;
  error?: string;
}

export async function sendUserAddedEmail({
  email,
  fullName,
  role,
  password,
  invitedByName = "Workspace Administrator",
}: SendInviteEmailParams): Promise<EmailSendResult> {
  const roleName = ROLE_LABELS[role] || "Sales Team Member";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://leads-to-sales-livid.vercel.app").trim().replace(/\/$/, "");
  const loginUrl = `${siteUrl}/login`;

  const subject = `Welcome to Pipeline OS — You've been added as ${roleName}`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 36px 32px; text-align: left; border-bottom: 2px solid #3b82f6;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="display: inline-block; background-color: #3b82f6; color: #ffffff; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">
                      Pipeline OS
                    </div>
                    <h1 style="margin: 16px 0 6px 0; color: #ffffff; font-size: 22px; font-weight: 700; line-height: 1.3;">
                      Welcome to the Workspace
                    </h1>
                    <p style="margin: 0; color: #94a3b8; font-size: 14px;">
                      You have been added to the enterprise sales execution platform
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #334155;">
                Hello <strong>${fullName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #334155;">
                An administrator (${invitedByName}) has added your profile to <strong>Pipeline OS</strong>. You now have full access to manage leads, track deals, and collaborate with your team.
              </p>

              <!-- Credentials Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; border-radius: 12px; border: 1px solid #cbd5e1; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 20px 24px;">
                    <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">
                      Your Account Information
                    </p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="4" style="font-size: 14px; color: #1e293b;">
                      <tr>
                        <td width="35%" style="color: #64748b; font-weight: 500;">Role / Profile:</td>
                        <td><strong style="color: #0f172a; background-color: #e2e8f0; padding: 3px 8px; border-radius: 6px;">${roleName}</strong></td>
                      </tr>
                      <tr>
                        <td style="color: #64748b; font-weight: 500;">Login Email:</td>
                        <td><strong style="color: #0f172a;">${email}</strong></td>
                      </tr>
                      ${
                        password
                          ? `<tr>
                        <td style="color: #64748b; font-weight: 500;">Initial Password:</td>
                        <td><code style="background-color: #ffffff; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 6px; font-family: monospace; font-size: 13px; color: #2563eb; font-weight: 600;">${password}</code></td>
                      </tr>`
                          : ""
                      }
                      <tr>
                        <td style="color: #64748b; font-weight: 500;">Workspace URL:</td>
                        <td><a href="${siteUrl}" style="color: #2563eb; text-decoration: none;">${siteUrl}</a></td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Call to Action Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 28px;">
                <tr>
                  <td align="center">
                    <a href="${loginUrl}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 14px 32px; border-radius: 10px; font-size: 15px; font-weight: 600; text-decoration: none; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.25);">
                      Log In to Workspace &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px;">
                <p style="margin: 0; font-size: 13px; color: #92400e; line-height: 1.5;">
                  <strong>Security Reminder:</strong> For your security, we recommend changing your temporary password after logging in by visiting <strong>Settings &rarr; My Profile</strong>.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.6;">
                If you have any questions or did not expect to be added, please contact your workspace administrator directly.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                This automated notification was sent by Pipeline OS for workspace management.<br>
                &copy; ${new Date().getFullYear()} Pipeline OS. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

  const textContent = `
Welcome to Pipeline OS!

Hello ${fullName},

An administrator (${invitedByName}) has added your profile to Pipeline OS as ${roleName}.

Your Account Information:
- Role / Profile: ${roleName}
- Login Email: ${email}
${password ? `- Initial Password: ${password}\n` : ""}- Workspace URL: ${siteUrl}

Log in to your workspace here:
${loginUrl}

Security Reminder:
We recommend changing your password after signing in by navigating to Settings -> My Profile.

Pipeline OS Sales Execution Platform
`.trim();

  // 1. Try Resend if RESEND_API_KEY is configured
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const fromEmail = process.env.RESEND_FROM || "Pipeline OS <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject,
          html: htmlContent,
          text: textContent,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        console.log(`[Email] Sent welcome email via Resend to ${email} (ID: ${resData.id})`);
        return { success: true, provider: "resend", messageId: resData.id };
      } else {
        const errorMsg = resData?.message || (typeof resData === "object" ? JSON.stringify(resData) : String(resData));
        console.warn(`[Email] Resend API error:`, resData);
        return { success: false, provider: "resend", error: errorMsg };
      }
    } catch (err: any) {
      console.error(`[Email] Failed to send via Resend:`, err);
      return { success: false, provider: "resend", error: err?.message || "Failed to reach Resend API" };
    }
  }

  // 2. Try Nodemailer SMTP if SMTP_HOST is configured
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const fromAddress = process.env.SMTP_FROM || `"Pipeline OS" <${smtpUser}>`;
      const info = await transporter.sendMail({
        from: fromAddress,
        to: email,
        subject,
        html: htmlContent,
        text: textContent,
      });

      console.log(`[Email] Sent welcome email via SMTP to ${email} (MessageId: ${info.messageId})`);
      return { success: true, provider: "smtp", messageId: info.messageId };
    } catch (err: any) {
      console.error(`[Email] Failed to send via SMTP:`, err);
      return { success: false, provider: "smtp", error: err?.message || "Failed to deliver via SMTP" };
    }
  }

  // 3. Fallback: Log email details cleanly in server logs & system telemetry
  console.log(`[Email Notification Simulated - No External SMTP/Resend Key Configured]`);
  console.log(`To: ${fullName} <${email}>`);
  console.log(`Subject: ${subject}`);
  console.log(`Role: ${roleName}`);
  if (password) console.log(`Temporary Password: ${password}`);
  console.log(`Login URL: ${loginUrl}`);

  return {
    success: true,
    provider: "console",
  };
}
