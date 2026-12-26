# DocVault

Application de gestion des fichiers d'entreprise (monorepo Bun).

## Structure

- `apps/web` : Next.js 16 (App Router, API routes, dashboard admin, Drizzle ORM + PostgreSQL, HeroUI).
- `apps/mobile` : Expo 58 / React Native (Expo Router, Uniwind, HeroUI Native, `expo-secure-store`).
- `workspaces/shared` : Types, constantes et contrats partagés entre `web` et `mobile`.

## Variables d'environnement (`apps/web`)

- `DATABASE_URL` : Chaîne de connexion PostgreSQL utilisée par Drizzle.
- `BETTER_AUTH_SECRET` : Clé secrète pour la signature des sessions Better Auth.
- `BETTER_AUTH_URL` : URL publique de l'API web (ex. `http://localhost:3000`).

## Commandes utiles

```bash
bun run dev:web
bun run dev:mobile
bun run build:web
bun run lint
bun run format
```

## Migrations Drizzle

Depuis `apps/web` :

```bash
bunx drizzle-kit generate
bunx drizzle-kit migrate
```
