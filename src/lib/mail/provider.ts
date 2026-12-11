import nodemailer from "nodemailer";
import { Resend } from "resend";

interface MailProvider {
  send(
    notificationId: string,
    mail: { to: string; subject: string; html: string; text: string },
  ): Promise<void>;
}

export function getMailProvider(): MailProvider | null {
  if (process.env.VERCEL_ENV === "preview") return null;
  const from = process.env.MAIL_FROM;
  if (!from) throw new Error("MAIL_FROM is required");
  switch (process.env.MAIL_DRIVER) {
    case "resend": {
      const client = new Resend(process.env.RESEND_API_KEY);
      return {
        async send(id, mail) {
          const { error } = await client.emails.send(
            { from, ...mail },
            {
              idempotencyKey: `notification/${id}`,
              signal: AbortSignal.timeout(5000),
            },
          );
          if (error) throw new Error(error.name);
        },
      };
    }
    case "smtp": {
      const port = Number(process.env.SMTP_PORT || 1025);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "localhost",
        port,
        secure: port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
        connectionTimeout: 3000,
        greetingTimeout: 3000,
        socketTimeout: 5000,
      });
      return {
        async send(id, mail) {
          await transport.sendMail({
            from,
            ...mail,
            messageId: `<${id}@sipinjam.local>`,
          });
        },
      };
    }
    default:
      throw new Error("MAIL_DRIVER must be smtp or resend");
  }
}
