import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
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

export async function apiUploadFile(
  path: string,
  fileUri: string,
  mimeType: string,
) {
  const baseURL = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!baseURL) throw new Error('EXPO_PUBLIC_API_BASE_URL is not configured.');
  const cookie = await authClient.getCookie();
  const result = await FileSystem.uploadAsync(
    new URL(path, baseURL).toString(),
    fileUri,
    {
      fieldName: 'file',
      mimeType,
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      headers: cookie ? { cookie } : {},
    },
  );
  const body = JSON.parse(result.body) as {
    error?: string;
    document?: unknown;
  };
  if (result.status < 200 || result.status >= 300) {
    throw new Error(body.error ?? 'Document upload failed.');
  }
  return body;
}

export async function apiDownloadFile(
  path: string,
  fileName: string,
  mimeType: string,
) {
  const baseURL = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!baseURL) throw new Error('EXPO_PUBLIC_API_BASE_URL is not configured.');
  if (!FileSystem.cacheDirectory)
    throw new Error('Device cache directory is unavailable.');
  const cookie = await authClient.getCookie();
  const safeName = fileName.replace(/[\\\\/:*?<>|]/g, '_').replaceAll('"', '_');
  const destination = `${FileSystem.cacheDirectory}${Date.now()}-${safeName}`;
  const result = await FileSystem.downloadAsync(
    new URL(path, baseURL).toString(),
    destination,
    { headers: cookie ? { cookie } : {} },
  );
  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      'Document download failed. Check your access and try again.',
    );
  }
  await Sharing.shareAsync(result.uri, {
    mimeType,
    dialogTitle: `Share ${fileName}`,
  });
}
