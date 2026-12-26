import { Resend } from 'resend';
import { env } from '@/utils/env';

let resend: Resend | undefined;

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  resend ??= new Resend(env.resendApiKey());
  const result = await resend.emails.send({
    from: env.resendFromEmail(),
    to,
    subject,
    html,
  });
  if (result.error) {
    throw new Error(`Email delivery failed: ${result.error.message}`);
  }
  return result.data;
}
