import { authClient } from './auth/client';

export async function apiFetch(
  path: string,
  init: Parameters<typeof fetch>[1] = {},
) {
  const baseURL = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!baseURL) throw new Error('EXPO_PUBLIC_API_BASE_URL is not configured.');

  const cookie = await authClient.getCookie();
  const headers = new Headers(init.headers);
  if (cookie) headers.set('cookie', cookie);

  return fetch(new URL(path, baseURL), {
    ...init,
    headers,
  });
}
