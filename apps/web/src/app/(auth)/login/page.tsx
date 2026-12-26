'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, Label } from '@heroui/react';
import { Brand } from '@/components/brand';
import { authClient } from '@/utils/auth/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) setError(result.error.message ?? 'Unable to sign in.');
      else {
        const requested = new URLSearchParams(window.location.search).get('callbackURL');
        router.replace(requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/workspace');
      }
    } catch {
      setError('A network error occurred. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-12 text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,var(--accent)_0%,transparent_32%)] opacity-[.08]" />
      <div className="relative w-full max-w-[440px]">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <Card className="border border-separator bg-surface shadow-xl shadow-black/5">
          <Card.Header className="gap-2 px-7 pt-8">
            <Card.Title className="text-2xl font-bold tracking-tight">Welcome back</Card.Title>
            <Card.Description className="text-sm">Sign in to continue to your secure workspace.</Card.Description>
          </Card.Header>
          <Card.Content className="px-7 pb-8">
            <form onSubmit={submit} className="grid gap-5">
              <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" required className="w-full" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required className="w-full" />
              </div>
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              <Button type="submit" fullWidth isDisabled={busy} className="mt-1 font-semibold">{busy ? 'Signing in…' : 'Sign in'}</Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">New to DocVault? <Link className="font-semibold text-accent underline-offset-4 hover:underline" href="/sign-up">Create an account</Link></p>
          </Card.Content>
        </Card>
        <p className="mt-6 text-center text-xs text-muted">Your documents stay organized, protected and accessible.</p>
      </div>
    </main>
  );
}
