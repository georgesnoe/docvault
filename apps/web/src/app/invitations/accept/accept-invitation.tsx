'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card, Chip } from '@heroui/react';
import { Brand } from '@/components/brand';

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

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="w-full max-w-md"><div className="mb-8 flex justify-center"><Brand/></div>
        <Card className="border border-separator bg-surface shadow-xl shadow-black/5">
          <Card.Header className="gap-2 px-7 pt-8"><Card.Title className="text-2xl">Join an organization</Card.Title><Card.Description>You’ve been invited to collaborate in a DocVault workspace.</Card.Description></Card.Header>
          <Card.Content className="px-7 pb-8"><p className="text-sm leading-6 text-muted">Accept this invitation using the DocVault account associated with the invited email address. Your email must be verified.</p>
            <Button fullWidth className="mt-6" onPress={() => void accept()} isDisabled={busy || !token}>{busy ? 'Accepting…' : 'Accept invitation'}</Button>
            {message && <Chip color="success" variant="soft" className="mt-4">{message}</Chip>}
            {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
            {needsSignIn && <p className="mt-4 text-sm text-muted"><Link className="font-semibold text-accent hover:underline" href={signInHref}>Sign in</Link> with the invited email, or <Link className="font-semibold text-accent hover:underline" href={signUpHref}>create an account</Link> using that address.</p>}
          </Card.Content>
        </Card>
      </div>
    </main>
  );
}
