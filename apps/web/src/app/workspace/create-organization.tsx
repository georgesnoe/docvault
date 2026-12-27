'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function CreateOrganization() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
      const result = await response.json();
      if (!response.ok) setError(result.error ?? 'Unable to create organization.');
      else router.refresh();
    } catch { setError('A network error occurred.'); }
    finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="mx-auto mt-6 grid w-full max-w-sm gap-3 text-left"><Label htmlFor="organization-name">Organization name</Label><Input id="organization-name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Acme Inc." />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full" disabled={busy}>{busy ? 'Creating…' : 'Create workspace'}</Button></form>;
}
