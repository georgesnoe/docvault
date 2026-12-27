'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IconMailCheck } from '@tabler/icons-react';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authClient } from '@/utils/auth/client';

export function VerifyEmail({ email, callbackURL }: { email: string; callbackURL: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function resend() {
    if (!email) { setError('Enter your email address on the sign-up page first.'); return; }
    setBusy(true); setMessage(''); setError('');
    try {
      const result = await authClient.sendVerificationEmail({ email, callbackURL });
      if (result.error) setError(result.error.message ?? 'Could not send the verification email.');
      else setMessage('A new verification link has been sent. Check your inbox and spam folder.');
    } catch { setError('A network error occurred. Please try again.'); }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10"><div className="w-full max-w-md"><div className="mb-8 flex justify-center"><Brand/></div><Card><CardHeader><div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><IconMailCheck className="size-6"/></div><CardTitle>Verify your email</CardTitle><CardDescription>One last step before your workspace is ready.</CardDescription></CardHeader><CardContent className="space-y-5"><p className="text-sm leading-6 text-muted-foreground">We sent a verification link to <strong className="text-foreground">{email || 'your email address'}</strong>. Open it to activate your account before signing in.</p><Button className="w-full" onClick={() => void resend()} disabled={busy || !email}>{busy ? 'Sending…' : 'Resend verification email'}</Button>{message && <p role="status" className="text-sm text-green-600 dark:text-green-400">{message}</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<p className="text-center text-sm text-muted-foreground">Already verified? <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">Sign in</Link></p></CardContent></Card></div></main>;
}
