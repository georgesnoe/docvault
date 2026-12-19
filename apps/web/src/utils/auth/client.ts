import { createAuthClient } from 'better-auth/react';

const authClient = createAuthClient({
  baseURL: process.env.API_BASE_URL,
});

export const { signIn, signUp, signOut } = authClient;
