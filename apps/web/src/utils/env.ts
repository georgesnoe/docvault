function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = {
  databaseUrl: () => required('DATABASE_URL'),
  authSecret: () => required('BETTER_AUTH_SECRET'),
  authUrl: () => required('BETTER_AUTH_URL'),
  storageDir: () => process.env.DOCVAULT_STORAGE_DIR ?? './.data/files',
  supabaseUrl: () => required('SUPABASE_URL'),
  supabaseSecretKey: () => {
    const value =
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!value)
      throw new Error(
        'Missing required environment variable: SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY',
      );
    return value;
  },
  supabaseStorageBucket: () =>
    process.env.SUPABASE_STORAGE_BUCKET ?? 'docvault',
  resendApiKey: () => required('RESEND_API_KEY'),
  resendFromEmail: () =>
    process.env.RESEND_FROM_EMAIL ??
    (process.env.NODE_ENV === 'development'
      ? 'DocVault <onboarding@resend.dev>'
      : required('RESEND_FROM_EMAIL')),
};
