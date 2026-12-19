import * as SecureStore from 'expo-secure-store';
import { createAuthClient } from 'better-auth/react';
import { expoClient } from '@better-auth/expo/client';

export const authClient = createAuthClient({
  baseURL: process.env.API_BASE_URL,
  plugins: [
    expoClient({
      scheme: 'docvault',
      storagePrefix: 'docvault',
      storage: SecureStore,
    }),
  ],
});
