import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { expo } from '@better-auth/expo';
import { db } from '@/utils/db/config';
import * as schema from '@/utils/db/schema';
import { env } from '@/utils/env';

const trustedOrigins = [
  'docvault://',
  ...(process.env.NODE_ENV === 'development' ? ['exp://'] : []),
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
  },
});
