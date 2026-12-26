'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, Label } from '@heroui/react';
import { Brand } from '@/components/brand';
import { authClient } from '@/utils/auth/client';

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const requested = new URLSearchParams(window.location.search).get('callbackURL');
      const callbackURL = requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/workspace';
      const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL });
      if (result.error) setError(result.error.message ?? 'Unable to create account.');
      else router.replace(`/verify-email?email=${encodeURIComponent(email.trim())}&callbackURL=${encodeURIComponent(callbackURL)}`);
    } catch {
      setError('A network error occurred. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-12 text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--accent)_0%,transparent_34%)] opacity-[.08]" />
      <div className="relative w-full max-w-[460px]">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <Card className="border border-separator bg-surface shadow-xl shadow-black/5">
          <Card.Header className="gap-2 px-7 pt-8">
            <Card.Title className="text-2xl font-bold tracking-tight">Create your account</Card.Title>
            <Card.Description>Set up your account and start organizing your team’s documents.</Card.Description>
          </Card.Header>
          <Card.Content className="px-7 pb-8">
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="name">Full name</Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Your name" required className="w-full" /></div>
              <div className="grid gap-2"><Label htmlFor="email">Email address</Label><Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@company.com" required className="w-full" /></div>
              <div className="grid gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" required className="w-full" /></div>
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              <Button type="submit" fullWidth isDisabled={busy} className="mt-2 font-semibold">{busy ? 'Creating account…' : 'Create account'}</Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">Already registered? <Link className="font-semibold text-accent underline-offset-4 hover:underline" href="/login">Sign in</Link></p>
          </Card.Content>
        </Card>
      </div>
    </main>
  );
}
