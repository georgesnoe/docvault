import { headers } from 'next/headers';
import { auth } from './config';

export async function getCurrentSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireCurrentSession() {
  const session = await getCurrentSession();
  if (!session) throw new Error('UNAUTHENTICATED');
  return session;
}
