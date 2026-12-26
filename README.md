# DocVault

Enterprise document management platform. The repository is a Bun monorepo containing a Next.js web application, an Expo mobile application and shared TypeScript contracts.

## Applications

- `apps/web`: Next.js App Router, Better Auth, Drizzle ORM and PostgreSQL.
- `apps/mobile`: Expo Router, React Native, Better Auth Expo client and HeroUI Native.
- `packages/shared`: shared API/domain contracts.

## Requirements

- Bun 1.4.5+
- PostgreSQL 17+
- Node-compatible runtime supported by Next.js 16 / Expo 58

## Local setup

1. Install dependencies: `bun install`.
2. Copy `apps/web/.env.example` to `apps/web/.env` and set a unique `BETTER_AUTH_SECRET`.
3. Start PostgreSQL: `docker compose up -d postgres`.
4. Generate and apply migrations: `bun run db:generate`, then `bun run db:migrate`.
5. Start web: `bun run dev:web`.
6. Start mobile: copy `apps/mobile/.env.example` to `apps/mobile/.env`, set an API URL reachable from the device, then run `bun run dev:mobile`.

For a physical device, set `EXPO_PUBLIC_API_BASE_URL` to a backend URL reachable from that device (not localhost).

## Environment variables

| Variable                   | Required | Purpose                                     |
| -------------------------- | -------: | ------------------------------------------- |
| `DATABASE_URL`             |      Yes | PostgreSQL connection string                |
| `BETTER_AUTH_SECRET`       |      Yes | Session/token signing secret                |
| `BETTER_AUTH_URL`          |      Yes | Canonical web/API origin                    |
| `NEXT_PUBLIC_API_BASE_URL` |      Web | Browser API origin; defaults to same-origin |
| `EXPO_PUBLIC_API_BASE_URL` |   Mobile | Reachable API origin                        |
| `DOCVAULT_STORAGE_DIR`     |       No | Local development storage directory         |

Never expose database credentials or the Better Auth secret through public-prefixed variables. Local disk storage is for development only; production deployments should use private object storage and a malware-scanning pipeline.

## Database

Drizzle schema lives in `apps/web/src/utils/db/schema.ts`; migrations are generated into `apps/web/drizzle`. Use `bun run db:studio` for local inspection.

## Quality checks

- `bun run typecheck`
- `bun run lint`
- `bun run format:check`
- `bun run build:web`

## CI/CD

GitHub Actions validates the web application and builds an Android APK from an Expo prebuild. The current Android artifact uses the generated debug signing key and is for development/testing only, not Play Store distribution or stable over-the-air updates. Before production release, configure a persistent release keystore and signing in CI, and confirm the Android package name and iOS bundle identifier. See `.github/workflows`.

## Security baseline

All organization-owned records must be scoped through an authenticated membership. Never trust an organization ID, storage key or owner ID supplied by a client without checking membership and authorization on the server. Uploaded files must remain private; do not serve the storage directory as static assets. The current filesystem adapter is a local-development implementation and is not suitable for ephemeral/serverless hosting; production must replace it with private object storage, configure request-body limits at the edge, and add malware scanning before enabling general uploads.
