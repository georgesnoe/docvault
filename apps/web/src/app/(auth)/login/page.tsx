'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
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
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (result.error) setError(result.error.message ?? 'Unable to sign in.');
      else {
        const requestedCallback = new URLSearchParams(
          window.location.search,
        ).get('callbackURL');
        const callbackURL =
          requestedCallback?.startsWith('/') &&
          !requestedCallback.startsWith('//')
            ? requestedCallback
            : '/workspace';
        router.replace(callbackURL);
      }
    } catch {
      setError('A network error occurred. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-5 py-12'>
      <form
        onSubmit={submit}
        className='w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm'
      >
        <Link
          href='/'
          className='text-xl font-bold'
        >
          DocVault
        </Link>
        <h1 className='mt-8 text-2xl font-bold'>Welcome back</h1>
        <p className='mt-2 text-sm text-slate-500 dark:text-slate-400'>
          Sign in to access your workspace.
        </p>
        <label className='mt-7 block text-sm font-medium'>
          Email
          <input
            required
            type='email'
            autoComplete='email'
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className='mt-2 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 outline-none focus:border-blue-600'
          />
        </label>
        <label className='mt-4 block text-sm font-medium'>
          Password
          <input
            required
            type='password'
            autoComplete='current-password'
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className='mt-2 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 outline-none focus:border-blue-600'
          />
        </label>
        {error && (
          <p
            role='alert'
            className='mt-4 text-sm text-red-600 dark:text-red-400'
          >
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className='mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-60'
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className='mt-6 text-center text-sm text-slate-500 dark:text-slate-400'>
          New to DocVault?{' '}
          <Link
            className='font-semibold text-blue-700 dark:text-blue-400'
            href='/sign-up'
          >
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}
