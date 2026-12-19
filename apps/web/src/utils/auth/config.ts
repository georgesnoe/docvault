import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/utils/db/config';
import { expo } from '@better-auth/expo';

export const auth = betterAuth({
  plugins: [expo()],
  trustedOrigins: [
    'docvault://',
    process.env.NODE_ENV === 'development' ? 'exp://' : '',
  ],
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
  },
});
