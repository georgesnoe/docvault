import { VerifyEmail } from './verify-email';

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; callbackURL?: string }> }) {
  const { email = '', callbackURL = '/workspace' } = await searchParams;
  const safeCallbackURL = callbackURL.startsWith('/') && !callbackURL.startsWith('//') ? callbackURL : '/workspace';
  return <VerifyEmail email={email} callbackURL={safeCallbackURL} />;
}
