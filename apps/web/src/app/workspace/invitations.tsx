'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';

interface Invitation {
  id: string;
  email: string;
  role: 'owner' | 'admin' | 'member';
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  invitedBy: string | null;
  expired: boolean;
}

export function OrganizationInvitations({
  organizationId,
  canInviteAdmin,
}: {
  organizationId: string;
  canInviteAdmin: boolean;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const response = await fetch(
      `/api/organizations/${organizationId}/invitations`,
    );
    const result = await response.json();
    if (response.ok) setInvitations(result.invitations ?? []);
    else setError(result.error ?? 'Could not load invitations.');
  }, [organizationId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/organizations/${organizationId}/invitations`)
      .then(async (response) => ({ response, result: await response.json() }))
      .then(({ response, result }) => {
        if (!active) return;
        if (response.ok) setInvitations(result.invitations ?? []);
        else setError(result.error ?? 'Could not load invitations.');
      })
      .catch(() => {
        if (active) setError('Could not load invitations.');
      });
    return () => {
      active = false;
    };
  }, [organizationId]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(
        `/api/organizations/${organizationId}/invitations`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role }),
        },
      );
      const result = await response.json();
      if (!response.ok) setError(result.error ?? 'Could not send invitation.');
      else {
        setEmail('');
        setRole('member');
        setMessage(`Invitation sent to ${result.email}.`);
        await load();
      }
    } catch {
      setError('A network error occurred while sending the invitation.');
    } finally {
      setBusy(false);
    }
  }

  async function revoke(invitationId: string) {
    setError('');
    setMessage('');
    try {
      const response = await fetch(
        `/api/organizations/${organizationId}/invitations/${invitationId}`,
        { method: 'DELETE' },
      );
      const result = await response.json();
      if (!response.ok)
        setError(result.error ?? 'Could not revoke invitation.');
      else {
        setMessage('Invitation revoked.');
        await load();
      }
    } catch {
      setError('A network error occurred while revoking the invitation.');
    }
  }

  return (
    <section className='mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6'>
      <h2 className='font-semibold'>Organization invitations</h2>
      <form
        onSubmit={invite}
        className='mt-4 flex flex-wrap gap-2'
      >
        <input
          required
          type='email'
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder='name@example.com'
          aria-label='Invitee email'
          className='min-w-48 flex-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm'
        />
        <select
          value={role}
          onChange={(event) =>
            setRole(event.target.value as 'member' | 'admin')
          }
          aria-label='Invitation role'
          className='rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm'
        >
          <option value='member'>Member</option>
          {canInviteAdmin && <option value='admin'>Admin</option>}
        </select>
        <button
          disabled={busy}
          className='rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50'
        >
          {busy ? 'Sendingï¿½' : 'Send invitation'}
        </button>
      </form>
      {message && (
        <p
          role='status'
          className='mt-3 text-sm text-green-700 dark:text-green-400'
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role='alert'
          className='mt-3 text-sm text-red-600 dark:text-red-400'
        >
          {error}
        </p>
      )}
      <ul className='mt-4 divide-y divide-slate-100'>
        {invitations.map((item) => {
          const pending = !item.acceptedAt && !item.revokedAt && !item.expired;
          const status = item.acceptedAt
            ? 'Accepted'
            : item.revokedAt
              ? 'Revoked'
              : pending
                ? 'Pending'
                : 'Expired';
          return (
            <li
              key={item.id}
              className='flex flex-wrap items-center justify-between gap-3 py-3 text-sm'
            >
              <div>
                <p className='font-medium text-slate-800 dark:text-slate-100'>
                  {item.email}
                </p>
                <p className='mt-1 text-xs text-slate-500 dark:text-slate-400'>
                  {item.role} ï¿½ {status} ï¿½ expires{' '}
                  {new Date(item.expiresAt).toLocaleDateString()}
                </p>
              </div>
              {pending && (
                <button
                  type='button'
                  onClick={() => void revoke(item.id)}
                  className='text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-800'
                >
                  Revoke
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!invitations.length && (
        <p className='mt-4 text-sm text-slate-500 dark:text-slate-400'>
          No invitations yet.
        </p>
      )}
    </section>
  );
}
