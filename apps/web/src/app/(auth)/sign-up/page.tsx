'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { IconArrowRight } from '@tabler/icons-react';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/utils/auth/client';

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const requested = new URLSearchParams(window.location.search).get('callbackURL');
      const callbackURL = requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/workspace';
      const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password, callbackURL });
      if (result.error) setError(result.error.message ?? 'Unable to create account.');
      else router.replace(`/verify-email?email=${encodeURIComponent(email.trim())}&callbackURL=${encodeURIComponent(callbackURL)}`);
    } catch { setError('A network error occurred. Please try again.'); }
    finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center"><Brand /></div>
        <Card>
          <CardHeader className="space-y-1"><CardTitle className="text-2xl">Create your account</CardTitle><CardDescription>Set up your account and start organizing your team’s documents.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="name">Full name</Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Your name" required /></div>
              <div className="grid gap-2"><Label htmlFor="email">Email address</Label><Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@company.com" required /></div>
              <div className="grid gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" required /></div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="mt-2 w-full" disabled={busy}>{busy ? 'Creating account…' : <>Create account <IconArrowRight data-icon="inline-end" /></>}</Button>
            </form>
            <div className="mt-6 border-t pt-5 text-center text-sm text-muted-foreground">Already registered? <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">Sign in</Link></div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
