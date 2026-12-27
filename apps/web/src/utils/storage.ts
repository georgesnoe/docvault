import { createClient } from '@supabase/supabase-js';
import { env } from './env';

const bucket = env.supabaseStorageBucket();
export const SUPPORTED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
]);
let supabase: ReturnType<typeof createClient> | undefined;

function getSupabase() {
  supabase ??= createClient(env.supabaseUrl(), env.supabaseSecretKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return supabase;
}

export async function uploadObject(
  key: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<void> {
  const { error } = await getSupabase()
    .storage.from(bucket)
    .upload(key, bytes, {
      contentType,
      upsert: false,
    });
  if (error) throw new Error(`Object storage upload failed: ${error.message}`);
}

export async function downloadObject(key: string): Promise<Uint8Array> {
  const { data, error } = await getSupabase()
    .storage.from(bucket)
    .download(key);
  if (error)
    throw new Error(`Object storage download failed: ${error.message}`);
  return new Uint8Array(await data.arrayBuffer());
}

export async function removeObjects(keys: string[]): Promise<void> {
  const uniqueKeys = [...new Set(keys.filter(Boolean))];
  if (uniqueKeys.length === 0) return;
  const { error } = await getSupabase().storage.from(bucket).remove(uniqueKeys);
  if (error) throw new Error(`Object storage removal failed: ${error.message}`);
}

export async function removeObject(key: string): Promise<void> {
  await removeObjects([key]);
}
