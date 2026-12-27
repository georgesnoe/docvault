'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { IconArrowRight, IconShieldCheck } from '@tabler/icons-react';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/utils/auth/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) setError(result.error.message ?? 'Unable to sign in.');
      else {
        const requested = new URLSearchParams(window.location.search).get('callbackURL');
        router.replace(requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/workspace');
      }
    } catch { setError('A network error occurred. Please try again.'); }
    finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to continue to your secure workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-5">
              <div className="grid gap-2"><Label htmlFor="email">Email address</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" required /></div>
              <div className="grid gap-2"><div className="flex items-center justify-between"><Label htmlFor="password">Password</Label></div><Input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required /></div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <IconArrowRight data-icon="inline-end" /></>}</Button>
            </form>
            <div className="mt-6 border-t pt-5 text-center text-sm text-muted-foreground">New to DocVault? <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/sign-up">Create an account</Link></div>
          </CardContent>
        </Card>
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground"><IconShieldCheck className="size-4" /> Your documents stay organized, protected and accessible.</p>
      </div>
    </main>
  );
}
