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

| Variable                    | Required | Purpose                                               |
| --------------------------- | -------: | ----------------------------------------------------- |
| `DATABASE_URL`              |      Yes | PostgreSQL connection string                          |
| `BETTER_AUTH_SECRET`        |      Yes | Session/token signing secret                          |
| `BETTER_AUTH_URL`           |      Yes | Canonical web/API origin                              |
| `NEXT_PUBLIC_API_BASE_URL`  |      Web | Browser API origin; defaults to same-origin           |
| `EXPO_PUBLIC_API_BASE_URL`  |   Mobile | Reachable API origin                                  |
| `DOCVAULT_STORAGE_DIR`      |       No | Legacy local storage directory (unused with Supabase) |
| `SUPABASE_URL`              |      Yes | Supabase project URL                                  |
| `SUPABASE_SECRET_KEY`       |     Yes* | Server-only Supabase secret key                       |
| `SUPABASE_SERVICE_ROLE_KEY` |     Yes* | Legacy server-only service-role key fallback          |
| `SUPABASE_STORAGE_BUCKET`   |       No | Private Storage bucket; defaults to `docvault`        |
| `RESEND_API_KEY`            |      Yes | Server-only Resend API key with email-send permission |
| `RESEND_FROM_EMAIL`         | Production | Sender identity on a domain verified in Resend       |

Never expose database credentials, Supabase secret/service-role keys, the Resend API key or the Better Auth secret through public-prefixed variables. DocVault stores uploaded objects in a private Supabase Storage bucket (default `docvault`) using `SUPABASE_SECRET_KEY` (preferred), falling back to `SUPABASE_SERVICE_ROLE_KEY`. The configured bucket currently permits PDF, JPEG, PNG, WebP and CSV files up to 25 MB. Keep the bucket private; downloads are retrieved through authenticated API routes.

Resend delivers email verification links and organization invitations. For local development, the sender defaults to `DocVault <onboarding@resend.dev>`; Resend restricts that shared test sender to the email address associated with your Resend account. Before sending to other recipients or deploying, verify a domain in Resend and set `RESEND_FROM_EMAIL` to an address on that domain (for example, `DocVault <noreply@example.com>`). The API key only needs email-send permission; domain administration is not required by DocVault.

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

All organization-owned records must be scoped through an authenticated membership. Never trust an organization ID, storage key or owner ID supplied by a client without checking membership and authorization on the server. Uploaded files must remain private; downloads are authorized and proxied through the API. Document deletion is currently soft deletion so documents can be restored; archived and deleted objects remain in Supabase Storage. Uploads are limited to 25 MB and the bucket's configured MIME allowlist. Better Auth uses database-backed rate limiting: a 100-request/minute global limit, stricter sign-in/sign-up limits, and a 3-request/minute password-reset/verification limit. Email verification is required before password sign-in; organization invitations are single-use, expire after seven days, and are restricted to verified accounts using the invited email address. Configure request-body limits at the edge and add malware scanning before enabling unrestricted uploads. Resource-level permissions beyond owner/admin/member roles remain to be completed.
