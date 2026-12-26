import { createAuthClient } from 'better-auth/react';

// Keep browser auth requests same-origin. The web app serves its own Better Auth
// routes; using a LAN URL here can trigger cross-origin OPTIONS preflights.
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;
