# StreamEquestrian
A central media hub for all things equestrian.

## Vision
One free, easy place to watch and learn about horse sport. It serves riders, trainers and coaches, breeders, writers, fans of English and Western disciplines, and anyone with no horse experience at all. Newcomers get plain-language guides; experienced people get fast access to replays, events and governing bodies.

## Audience
- Riders and athletes in every discipline, including Western
- Coaches and trainers
- Breeders and horse owners
- Writers and journalists
- Fans
- Complete beginners

## Content types
Events, disciplines (polo, eventing, show jumping, dressage, racing, Western, hunting, endurance and more), live streams, replays (VODs), videos, articles, venues and organizations.

## Where media comes from
- **Videos:** official YouTube embeds from the owner's own channel (`src/lib/content.ts`), plus freely licensed clips from Wikimedia Commons. Instagram posts can be embedded when submitted and approved.
- **Photos:** Wikimedia Commons, shown with photographer and license.
- **No AI-generated images or video.** See `CONTENT_POLICY.md` for the rules and the review checklist.

## Cost
Everything runs on free tiers: Vercel (hosting), Supabase (database and auth) and GitHub (code and CI). Check each provider's current limits. A custom domain is optional (about $10 to $15 a year). Upstash Redis for rate limiting is optional and also has a free tier.

## Status
Done:
- Secure Next.js and Supabase platform, with authentication, row-level security and moderation.
- Disciplines: polo, show jumping, eventing, dressage, racing, Western, hunting, endurance.
- 15 approved YouTube videos from official channels, with a `/videos` library and a detail page for each.
- Licensed photos and video from Wikimedia Commons, with credit and license shown.
- Instagram embed support, weekly automatic embed health check (`npm run check:embeds`).

## Roadmap
1. Replace unverified sample images in `public/` with credited, real photographs.
2. Add a verified Western video and more beginner explainers.
3. Add article, venue and organization pages backed by the database.
4. Add breeds, breeding and coaching content, then a verified coach directory.
5. Add a real events calendar with current dates.
6. Livestream discovery (plan phase 5), after a rights and cost review.
7. Accessibility audit and launch hardening (plan phase 4 gate).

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
