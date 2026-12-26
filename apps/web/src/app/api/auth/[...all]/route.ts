import { auth } from '@/utils/auth/config';
import { toNextJsHandler } from 'better-auth/next-js';

// The Drizzle PostgreSQL TCP driver requires the Node.js runtime.
export const runtime = 'nodejs';

export const { POST, GET } = toNextJsHandler(auth);
