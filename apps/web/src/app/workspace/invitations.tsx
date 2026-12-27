'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { IconMailPlus, IconX } from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Invitation {
  id: string; email: string; role: 'owner' | 'admin' | 'member'; expiresAt: string;
  acceptedAt: string | null; revokedAt: string | null; createdAt: string;
  invitedBy: string | null; expired: boolean;
}

export function OrganizationInvitations({ organizationId, canInviteAdmin }: { organizationId: string; canInviteAdmin: boolean }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const response = await fetch(`/api/organizations/${organizationId}/invitations`);
    const result = await response.json();
    if (response.ok) setInvitations(result.invitations ?? []);
    else setError(result.error ?? 'Could not load invitations.');
  }, [organizationId]);

  useEffect(() => { let active = true; fetch(`/api/organizations/${organizationId}/invitations`).then(async (response) => ({ response, result: await response.json() })).then(({ response, result }) => { if (!active) return; if (response.ok) setInvitations(result.invitations ?? []); else setError(result.error ?? 'Could not load invitations.'); }).catch(() => { if (active) setError('Could not load invitations.'); }); return () => { active = false; }; }, [organizationId]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`/api/organizations/${organizationId}/invitations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, role }) });
      const result = await response.json();
      if (!response.ok) setError(result.error ?? 'Could not send invitation.');
      else { setEmail(''); setRole('member'); setMessage(`Invitation sent to ${result.email}.`); await load(); }
    } catch { setError('A network error occurred while sending the invitation.'); }
    finally { setBusy(false); }
  }

  async function revoke(invitationId: string) {
    setError(''); setMessage('');
    try {
      const response = await fetch(`/api/organizations/${organizationId}/invitations/${invitationId}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) setError(result.error ?? 'Could not revoke invitation.');
      else { setMessage('Invitation revoked.'); await load(); }
    } catch { setError('A network error occurred while revoking the invitation.'); }
  }

  return <section className="space-y-5">
    <form onSubmit={invite} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
      <div className="grid gap-2"><Label htmlFor="invite-email">Email address</Label><Input id="invite-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required /></div>
      <div className="grid gap-2"><Label htmlFor="invite-role">Role</Label><Select value={role} onValueChange={(value) => setRole(value as 'member' | 'admin')}><SelectTrigger id="invite-role" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="member">Member</SelectItem>{canInviteAdmin && <SelectItem value="admin">Admin</SelectItem>}</SelectContent></Select></div>
      <Button type="submit" disabled={busy}>{busy ? 'Sending…' : <><IconMailPlus data-icon="inline-start"/>Send invite</>}</Button>
    </form>
    {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="divide-y">
      {invitations.map((item) => {
        const pending = !item.acceptedAt && !item.revokedAt && !item.expired;
        const status = item.acceptedAt ? 'Accepted' : item.revokedAt ? 'Revoked' : pending ? 'Pending' : 'Expired';
        return <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{item.email}</p><p className="mt-1 text-xs text-muted-foreground">{item.role} · Expires {new Date(item.expiresAt).toLocaleDateString()}</p></div><div className="flex items-center gap-2"><Badge variant={pending ? 'secondary' : item.acceptedAt ? 'default' : 'outline'}>{status}</Badge>{pending && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void revoke(item.id)} aria-label={`Revoke invitation for ${item.email}`}><IconX/>Revoke</Button>}</div></div>;
      })}
      {!invitations.length && <p className="py-4 text-sm text-muted-foreground">No invitations yet.</p>}
    </div>
  </section>;
}
