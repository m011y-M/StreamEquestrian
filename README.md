# StreamEquestrian
A central media hub for all things equestrian.

See the [architecture and development plan](docs/architecture-development-plan.md)
for the proposed stack, security model, folder structure, risks, and phased
implementation approach.

## Local development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` only when provider credentials are needed.
Never place private credentials in variables prefixed with `NEXT_PUBLIC_`.

## Validation

```bash
npm run typecheck
npm run build
# or
npm run check
```

## Supabase and Phase 2

The local database configuration is in `supabase/config.toml`. Apply migrations
and run RLS policy tests with:

```bash
npx supabase start
npx supabase db reset
npm run db:test
```

Copy `.env.example` to `.env.local` and set the project URL and publishable key
for hosted or local Supabase. `SUPABASE_SECRET_KEY` is server-only and must never
be exposed through a `NEXT_PUBLIC_*` variable.

## Production deployment

StreamEquestrian is a Next.js server application and should be deployed on a
Node-capable host such as Vercel. GitHub Actions performs type and build checks,
while Vercel or an equivalent host should create the public HTTPS deployment.

1. Connect the GitHub repository to Vercel.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
   `NEXT_PUBLIC_SITE_URL`, and `SUPABASE_SECRET_KEY` as environment variables.
3. Add the production callback URL to Supabase Auth redirect settings.
4. Apply production migrations with `npx supabase db push`.
5. Add the domain in Vercel and configure its DNS records at the registrar.

Only public configuration may use a `NEXT_PUBLIC_*` variable. Keep service-role
and webhook secrets exclusively in the host secret manager.
