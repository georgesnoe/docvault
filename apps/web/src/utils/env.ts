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
};
