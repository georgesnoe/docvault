import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { expo } from '@better-auth/expo';
import { db } from '@/utils/db/config';
import * as schema from '@/utils/db/schema';
import { env } from '@/utils/env';
import { sendEmail } from '@/utils/email';

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const trustedOrigins = [
  'docvault://',
  new URL(env.authUrl()).origin,
  ...(process.env.NODE_ENV === 'development'
    ? ['exp://', 'http://localhost:3000', 'http://127.0.0.1:3000']
    : []),
];

export const auth = betterAuth({
  appName: 'DocVault',
  baseURL: env.authUrl(),
  secret: env.authSecret(),
  plugins: [expo()],
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: 'Verify your DocVault email address',
        html: `<p>Hello ${escapeHtml(user.name)},</p><p>Confirm your email address to activate your DocVault account.</p><p><a href="${url}">Verify email address</a></p><p>If you did not create a DocVault account, you can ignore this message.</p>`,
      });
    },
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    window: 60,
    max: 100,
  },
});
