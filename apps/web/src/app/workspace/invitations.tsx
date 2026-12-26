'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button, Chip, Input, Label, ListBox, Select } from '@heroui/react';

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

  useEffect(() => {
    let active = true;
    fetch(`/api/organizations/${organizationId}/invitations`).then(async (response) => ({ response, result: await response.json() })).then(({ response, result }) => {
      if (!active) return;
      if (response.ok) setInvitations(result.invitations ?? []);
      else setError(result.error ?? 'Could not load invitations.');
    }).catch(() => { if (active) setError('Could not load invitations.'); });
    return () => { active = false; };
  }, [organizationId]);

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

  return (
    <section className="grid gap-4">
      <form onSubmit={invite} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
        <div className="grid gap-2"><Label htmlFor="invite-email">Email address</Label><Input id="invite-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required className="w-full"/></div>
        <div className="grid gap-2"><Select aria-label="Invitation role" selectedKey={role} onSelectionChange={(key) => setRole(key as 'member' | 'admin')} className="w-full"><Label>Role</Label><Select.Trigger><Select.Value/><Select.Indicator/></Select.Trigger><Select.Popover><ListBox><ListBox.Item id="member" textValue="Member">Member</ListBox.Item>{canInviteAdmin && <ListBox.Item id="admin" textValue="Admin">Admin</ListBox.Item>}</ListBox></Select.Popover></Select></div>
        <Button type="submit" isDisabled={busy}>{busy ? 'Sending…' : 'Send invite'}</Button>
      </form>
      {message && <Chip color="success" variant="soft">{message}</Chip>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="divide-y divide-separator">
        {invitations.map((item) => {
          const pending = !item.acceptedAt && !item.revokedAt && !item.expired;
          const status = item.acceptedAt ? 'Accepted' : item.revokedAt ? 'Revoked' : pending ? 'Pending' : 'Expired';
          return <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{item.email}</p><p className="mt-1 text-xs text-muted">{item.role} · {status} · expires {new Date(item.expiresAt).toLocaleDateString()}</p></div><div className="flex items-center gap-2"><Chip size="sm" variant="soft" color={pending ? 'warning' : item.acceptedAt ? 'success' : 'default'}>{status}</Chip>{pending && <Button size="sm" variant="danger" onPress={() => void revoke(item.id)}>Revoke</Button>}</div></div>;
        })}
      </div>
      {!invitations.length && <p className="text-sm text-muted">No invitations yet.</p>}
    </section>
  );
}
