'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconUsers } from '@tabler/icons-react';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  async function accept() {
    setBusy(true); setMessage(''); setError(''); setNeedsSignIn(false);
    try {
      const response = await fetch('/api/invitations/accept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? 'Unable to accept this invitation.'); setNeedsSignIn(response.status === 401); }
      else { setMessage('Invitation accepted. Opening your workspace…'); router.replace('/workspace'); }
    } catch { setError('A network error occurred. Please try again.'); }
    finally { setBusy(false); }
  }
  const callbackURL = `/invitations/accept?token=${token}`;
  const signInHref = `/login?callbackURL=${encodeURIComponent(callbackURL)}`;
  const signUpHref = `/sign-up?callbackURL=${encodeURIComponent(callbackURL)}`;
  return <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10"><div className="w-full max-w-md"><div className="mb-8 flex justify-center"><Brand/></div><Card><CardHeader><div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><IconUsers className="size-6"/></div><CardTitle>Join an organization</CardTitle><CardDescription>You’ve been invited to collaborate in a DocVault workspace.</CardDescription></CardHeader><CardContent className="space-y-5"><p className="text-sm leading-6 text-muted-foreground">Accept this invitation using the DocVault account associated with the invited email address. Your email must be verified.</p><Button className="w-full" onClick={() => void accept()} disabled={busy || !token}>{busy ? 'Accepting…' : 'Accept invitation'}</Button>{message && <p role="status" className="text-sm text-green-600 dark:text-green-400">{message}</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{needsSignIn && <p className="text-sm text-muted-foreground"><Link className="font-medium text-foreground underline-offset-4 hover:underline" href={signInHref}>Sign in</Link> with the invited email, or <Link className="font-medium text-foreground underline-offset-4 hover:underline" href={signUpHref}>create an account</Link> using that address.</p>}</CardContent></Card></div></main>;
}
