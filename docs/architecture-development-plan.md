StreamEquestrian Architecture and Development Plan

## 1. Purpose and scope

StreamEquestrian is a discovery and community platform for polo, eventing,
show-jumping, dressage, and other equestrian disciplines. The first release
should support accounts, discipline-aware discovery, community contributions,
moderation, and approved media. Livestreaming is a later capability, not a
reason to build a streaming backend in the first release.

This document defines the proposed architecture, security controls, risks,
folder layout, and implementation sequence. It is a plan only; it does not
create application code or provision services.

## 2. Recommended architecture

### Stack decision

- **Web application:** Next.js App Router, React, TypeScript.
- **Managed backend:** Supabase Auth, managed PostgreSQL, and Supabase Storage.
- **Validation:** Zod schemas shared at trusted boundaries (server-side
  validation remains authoritative).
- **Rate limiting:** a shared server-side limiter backed by managed Redis (for
  example, Upstash) or an equivalent managed service. Do not rely on per-process
  memory limits in a horizontally scaled deployment.
- **Hosting:** a managed Next.js host, with separate development, preview, and
  production projects/environments.

Supabase is a practical default because authentication, PostgreSQL, row-level
security (RLS), and object storage can be managed together. Keep the application
portable by isolating provider-specific calls behind server-side modules and
using PostgreSQL constraints and migrations as the source of data integrity.
Revisit the provider choice before implementation if organizational
requirements mandate a different vendor, region, or compliance posture.

### Request and trust boundaries

```text
Browser (untrusted)
  ├─ Public pages and interactive React UI
  ├─ Supabase publishable key only; user session is not an authorization policy
  └─ HTTPS requests
        ↓
Next.js server boundary (trusted application code)
  ├─ Route Handlers / Server Actions: authenticate, authorize, validate,
  │  rate-limit, and shape responses
  ├─ Server-only domain modules: discovery, publishing, moderation, uploads
  ├─ User-scoped database client for ordinary user requests
  └─ Privileged admin client only for narrowly defined operations
        ↓
Supabase Auth ─ PostgreSQL with RLS ─ private object storage
        ↓
Background jobs / media processor (later or managed service)
```

### Frontend and backend responsibilities

**Frontend**

- Render accessible pages, discovery filters, profiles, and community features.
- Collect user input and display validation feedback; never treat client
  validation or hidden controls as security controls.
- Use only public configuration and publishable keys. Do not embed service-role
  keys, database passwords, signing secrets, or private provider credentials.
- Avoid direct privileged operations. Where browser-to-Supabase access is used
  for narrowly scoped reads or uploads, RLS and Storage policies must enforce
  the same authorization independently of the UI.

**Backend**

- Resolve the authenticated identity from a verified server-side session.
- Authorize every operation against current database state, including object
  ownership, resource state, role, and relevant discipline/community scope.
- Validate and normalize all input, enforce rate limits, and return explicit,
  non-sensitive errors.
- Own moderation, publishing, upload authorization, account administration,
  audit events, and any privileged database operation.
- Use server-only modules for secrets and provider SDKs; mark secret-bearing
  modules as server-only and prevent imports into client components.

Begin as a **modular monolith**: a single Next.js deployment with strict
frontend/server module boundaries. This is simpler to operate than a separate
API service while still allowing media processing or live-event services to be
extracted when scale and operational needs justify them.

## 3. Identity, authorization, and data access

### Authentication

- Use Supabase Auth for sign-up, sign-in, email verification, password reset,
  session refresh, and supported social identity providers.
- Follow the provider's current Next.js SSR guidance: validate sessions on the
  server and use secure, HTTP-only, same-site cookies where applicable.
- Require verified email before actions such as publishing or uploading.
- Add MFA for administrators and moderators where supported; require stronger
  account recovery safeguards for privileged roles.
- Apply login, reset, verification, and invitation throttles. Avoid revealing
  whether an email address is registered in public error messages.
- Define account deletion, session revocation, and recovery procedures before
  launch.

### RBAC and authorization

Use a small initial role set, with roles assigned and changed only by trusted
administrative workflows:

| Role | Initial capabilities |
| --- | --- |
| Visitor | Read public, published content |
| Member | Manage own profile; save/follow content; participate where enabled |
| Contributor | Submit and manage own content; submissions may require review |
| Moderator | Review reports and moderate assigned content; no role administration |
| Administrator | Manage roles, platform configuration, and exceptional cases |

Roles should be stored in protected database tables or another server-controlled
source, not in user-editable profile metadata. Do not authorize from a client
claim, URL parameter, UI state, or stale cached role. If permissions differ by
discipline, event, or organization, model scoped membership separately rather
than multiplying global roles.

### Initial domain model

Start with explicit relational entities rather than a generic catch-all
content table:

- `profiles`: public profile fields keyed to the Auth user ID; keep private
  account/security data out of public profile reads.
- `disciplines`: controlled vocabulary for polo, eventing, show-jumping,
  dressage, and future disciplines.
- `events`: competitions or other scheduled equestrian events, with discipline,
  organizer, dates, and publication state.
- `media_items`: title, description, owner, discipline/event links, visibility,
  moderation/publication state, and media kind. Keep uploaded objects and
  external video references distinguishable.
- `upload_intents`: owner, opaque object key, expected constraints, processing
  state, and expiry; only trusted server/media processing can advance it to
  approved.
- `community_posts`, `comments`, and `reports`: author-owned contributions and
  reports, with explicit moderation state and auditable moderator actions.
- `roles` / `memberships`: protected global role assignments and optional
  discipline/event-scoped membership; users cannot write their own grants.
- `follows` / `saved_items`: user-owned relationship records with uniqueness
  constraints to prevent duplicate edges.
- `audit_events`: append-oriented security and moderation events with narrowly
  restricted read/write access.

Use immutable IDs, foreign keys, timestamps, publication-state constraints, and
indexes designed for discovery queries. Avoid storing secrets or unnecessary
sensitive personal data in application tables. Add livestream-specific records
only when that feature is approved.

Every write follows **authenticate → authorize → validate → rate-limit →
mutate → audit**. Check object-level permissions for every requested record
(including nested resources) and default to deny. Moderation privileges should
be scoped and auditable.

### PostgreSQL and Storage policies

- Enable RLS on every table reachable by an end-user database role. Revoke broad
  grants and define explicit policies for required operations.
- Policies must check the verified user identity and resource ownership or
  protected membership records. Separate read, insert, update, and delete
  policies; constrain updates so users cannot change ownership, publication
  state, moderation fields, or role assignments.
- Keep authorization-relevant role and membership tables inaccessible to
  self-service writes. Use restrictive foreign keys, `NOT NULL`, uniqueness,
  check constraints, and transactions as defense in depth.
- Test RLS as anonymous, ordinary member, owner, non-owner, moderator, and
  administrator. Include cross-user and cross-discipline access tests.
- Use a user-scoped database client for normal requests so RLS remains active.
  Avoid service-role access in routine request paths. If a privileged server
  operation is unavoidable, expose it through a narrow server-only function,
  validate all inputs, check authorization explicitly, and audit the action.
- Apply equivalent bucket and object policies to Storage; private by default.
  Do not assume database RLS automatically protects file objects.

## 4. Media upload and external video embeds

### Upload flow

1. An authenticated user requests an upload; the server checks role, quota,
   rate limit, declared size, and allowed media category.
2. The server creates a short-lived, single-object upload authorization for a
   private staging location. The client never receives storage credentials.
3. The server records an upload intent and ownership. On completion, a trusted
   process checks the actual file signature and size, scans for malware, and
   strips or normalizes risky metadata where appropriate.
4. Only approved media is promoted to a published/private destination. Store
   metadata and processing state in PostgreSQL; do not trust client-supplied
   MIME type, file name, or completion callback.
5. Serve approved content through controlled signed URLs or a CDN with
   appropriate cache/privacy behavior. Use short expiry for private content
   and support revocation by changing object access.

Set conservative upload limits, allowlist formats, generate opaque object
names, prevent path traversal, and define quota/retention rules. Do not serve
untrusted uploads from the application origin as active content. Define
moderation, takedown, abuse-reporting, and copyright workflows before enabling
public uploads.

### External video embedding

- Initially support a small allowlist of providers. Parse URLs on the server
  and store a provider identifier plus validated video ID, not arbitrary
  embed HTML.
- Render a fixed provider-specific iframe template with a restrictive
  `sandbox`, minimal permissions, `referrerPolicy`, and a Content Security
  Policy `frame-src` allowlist. Add only necessary permissions such as
  fullscreen.
- Never render user-submitted iframe markup or arbitrary HTML.
- Avoid server-side fetching of submitted URLs. If metadata previews later
  require fetching, use a constrained provider API/allowlist, block private,
  loopback, link-local, and reserved IP ranges, re-check every redirect, and
  enforce strict timeout and response-size limits to prevent SSRF.
- Provide a consent or click-to-load option where third-party tracking or
  privacy requirements warrant it.

## 5. Input, abuse, and error handling

- Define schemas for route parameters, query strings, request bodies, form
  submissions, and external provider responses. Parse and validate on the
  server; normalize where meaningful and enforce length, range, enum, and
  relational constraints in both application and database layers.
- Use parameterized queries / the database client's safe query APIs. Avoid
  dynamic SQL built from input, unsafe HTML rendering, and unsafe redirects.
- Apply distributed rate limits by authenticated user and, where appropriate,
  IP or action. Protect sign-in, search, comments, reports, uploads, invitations,
  and expensive endpoints. Add quotas and anti-automation controls for abuse
  hotspots.
- Return stable error codes and safe messages. Do not expose stack traces,
  SQL errors, secrets, internal identifiers, or whether another user's private
  record exists. Log diagnostic details server-side with a request/correlation
  ID.
- Handle exceptional states explicitly: expired sessions, duplicate writes,
  provider timeouts, partial uploads, retries, and unavailable dependencies.
  Use idempotency keys for retryable state-changing operations where duplicate
  execution would be harmful. Do not turn failures into success-shaped
  responses.
- Use CSRF defenses appropriate to cookie-authenticated mutations, secure
  headers (including CSP), output encoding, and safe redirect allowlists.

## 6. Future livestreaming readiness

Do not implement custom real-time media ingest in the initial release. When
product demand is validated, integrate a managed streaming provider behind a
`LiveStreamProvider` server-side interface.

The later design should include:

- A live-event record and explicit lifecycle/state transitions (scheduled,
  ready, live, ended, failed).
- Server-side authorization before issuing short-lived, narrowly scoped viewer
  tokens or ingest credentials. Never expose permanent provider keys to
  browsers; never put ingest credentials in logs or URLs.
- Webhook signature verification, replay protection, idempotent event
  handling, and reconciliation for missed/out-of-order callbacks.
- Moderation, reporting, geographic/content rights controls, capacity limits,
  privacy controls, recording retention, and a documented incident process.
- Independent rate limits and cost controls for token issuance and event
  creation; provider quotas and alerts to reduce denial-of-wallet risk.

Keep the first-release event/media model provider-neutral enough to attach
streams later, without building abstractions that have no initial use.

## 7. Security operations, logging, and backups

### Secrets and deployment

- Store secrets only in the host's secret manager and managed provider
  configuration. Use separate credentials per environment, least privilege,
  and a documented rotation procedure.
- Keep `.env.example` limited to variable names and safe placeholders. Never
  commit real secrets or include private variables in `NEXT_PUBLIC_*`.
- Protect preview deployments: use non-production data and credentials, access
  controls, and safe callback/redirect configuration.
- Pin and review dependencies; automate vulnerability alerts and updates.
  Protect CI with minimal permissions, reviewed workflow changes, secret
  scanning, and reproducible lockfiles.

### Security logging and alerting

- Record structured security events for authentication anomalies, denied
  access, role changes, moderation actions, upload lifecycle, account recovery,
  and administrative changes.
- Include timestamp, event type, actor (when known), target type/opaque ID,
  outcome, and request ID. Never log passwords, tokens, cookies, signed URLs,
  full payment/identity data, or unnecessary personal data.
- Restrict and protect audit-log writes and reads; monitor changes to roles,
  policy configuration, and log pipelines. Define retention and access
  controls.
- Alert on suspicious authentication patterns, repeated authorization
  failures, unusual upload volume, admin changes, provider errors, and
  unexpected cost/traffic spikes. Document incident triage and escalation.

### Backup and recovery

- Confirm managed PostgreSQL backup retention and point-in-time recovery
  coverage before production; enable the strongest practical option for the
  service tier.
- Back up database and media metadata consistently. Define separate object
  storage versioning/replication and deletion recovery expectations; database
  backups alone do not restore media objects.
- Set explicit Recovery Point Objective (RPO) and Recovery Time Objective
  (RTO) before launch based on product impact and provider capabilities.
- Encrypt backups, restrict restore permissions, and periodically test restores
  into an isolated environment. Verify both data integrity and application
  usability, and document who can initiate a restore.

## 8. Proposed folder structure

```text
.
├── docs/
│   └── architecture-development-plan.md
├── public/                         # Static, non-sensitive assets
├── src/
│   ├── app/                        # Next.js routes, layouts, loading/error UI
│   │   ├── (public)/               # Public discovery and content pages
│   │   ├── (account)/              # Sign-in, registration, account pages
│   │   ├── (community)/            # Authenticated community experiences
│   │   └── api/                    # Thin Route Handlers; HTTP boundary only
│   ├── components/
│   │   ├── ui/                     # Shared presentational components
│   │   └── forms/                  # Form UI; no authorization logic
│   ├── features/
│   │   ├── discovery/
│   │   ├── profiles/
│   │   ├── media/
│   │   ├── community/
│   │   └── moderation/
│   ├── server/                     # Server-only backend modules
│   │   ├── auth/                   # Session verification and authorization
│   │   ├── db/                     # Supabase clients, repositories, queries
│   │   ├── policies/               # Domain permission checks
│   │   ├── validation/             # Trusted request schemas
│   │   ├── rate-limit/
│   │   ├── storage/                # Upload authorization and lifecycle
│   │   ├── embeds/                 # Provider parsing and safe embed data
│   │   ├── audit/                  # Security events
│   │   └── errors/                 # Safe error mapping
│   ├── shared/
│   │   ├── contracts/              # Safe shared types and response shapes
│   │   └── constants/
│   └── middleware.ts               # Coarse request/session handling only
├── supabase/
│   ├── migrations/                 # Versioned schema, grants, RLS policies
│   ├── seed.sql                    # Non-sensitive local development data
│   └── tests/                      # Database/RLS policy tests
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example                    # Names and placeholders only
└── package.json
```

Keep `app/api` handlers thin: protocol concerns belong there; business rules
belong in `server` domain modules. Client components must not import `src/server`
or secret-bearing configuration. Use server-only import guards and lint/build
checks to enforce this boundary. Do not use middleware as the sole authorization
layer; each data operation must authorize independently.

## 9. Architectural risks and decisions

| Risk | Why it matters | Decision / mitigation |
| --- | --- | --- |
| UI-only authorization or IDOR | A user can alter IDs and call endpoints directly | Server-side object-level checks plus RLS; test owner/non-owner and role boundaries |
| Service-role key leakage or overuse | Bypasses RLS and can expose all tenant data | No service key in browser; avoid it in ordinary server requests; isolate and audit exceptional use |
| Incorrect RLS or Storage policy | A policy gap can expose private content | Deny by default, policy tests in CI, private buckets, explicit grants |
| Upload abuse or malicious files | Malware, oversized bills, content spoofing, unsafe serving | Short-lived staging uploads, quotas, content inspection, scanning, moderation |
| Arbitrary embeds / SSRF | Untrusted HTML or URL fetching can compromise users or backend | Provider allowlist, fixed templates, no arbitrary server fetch, CSP |
| Abuse and resource exhaustion | Search, uploads, and community actions can be automated | Shared rate limits, quotas, validation, monitoring, cost alarms |
| Managed-provider coupling | Auth/storage-specific behavior can complicate migration | Isolate provider SDK use; keep schema/migrations and domain contracts explicit |
| Platform outage or data loss | Discovery/community becomes unavailable or loses content | RPO/RTO, PITR, object recovery plan, tested restore procedure |
| Premature livestream investment | Real-time media introduces cost, safety, and operational complexity | Defer custom streaming; use a managed provider only after requirements are validated |
| Youth and safeguarding concerns | Equestrian communities may include minors | Establish age, privacy, reporting, moderation, and safeguarding policies before community launch |

## 10. Development sequence and completion gates

### Phase 0 — Product and threat-model decisions

- Confirm initial user journeys, public/private content, moderation model, age
  policy, supported media, data region, and launch jurisdictions.
- Identify sensitive data, trust boundaries, abuse cases, and third-party
  providers; document threats and owners.
- Set initial availability, RPO/RTO, retention, and incident-response targets.

**Gate:** approved product scope, data classification, and threat model.

### Phase 1 — Foundations

- Create the Next.js TypeScript project, environments, CI, lint/type checks,
  secret scanning, dependency alerts, and safe configuration handling.
- Configure Supabase projects, migrations, auth callback domains, and local
  development workflow.
- Establish server/client import boundaries and standard safe error responses.

**Gate:** clean CI; no secrets in client bundles; environment separation tested.

### Phase 2 — Identity and database security

- Define initial schema for profiles, disciplines, media references, community
  content, roles/memberships, reports, and audit events.
- Add constraints, grants, RLS policies, and private Storage policies in
  migrations.
- Implement auth/session flows and server-side authorization helpers.
- Add tests for anonymous, member, owner, non-owner, moderator, and
  administrator scenarios.

**Gate:** negative authorization and RLS tests pass; no privileged role can be
self-assigned.

### Phase 3 — Core discovery and community

- Build public discovery and discipline-aware browsing.
- Add profile and community contribution workflows with server validation,
  moderation states, rate limits, and safe errors.
- Add security event logging and abuse-reporting flows.

**Gate:** core journeys work end to end; permission tests cover direct endpoint
calls, not only UI controls.

### Phase 4 — Media and launch hardening

- Add private staging upload, inspection/scanning, moderation, and controlled
  delivery.
- Add provider-allowlisted video embeds and CSP.
- Perform dependency/security review, accessibility checks, restore drill,
  operational alert test, and incident-response walkthrough.

**Gate:** upload abuse cases, policy tests, and restore procedure verified;
production launch checklist signed off.

### Phase 5 — Livestream discovery and integration

- Validate audience, rights, moderation, costs, and operational ownership.
- Select a managed streaming provider; implement provider adapter, signed
  short-lived access, verified webhooks, idempotency, cost controls, and
  lifecycle reconciliation.

**Gate:** security and operational review of the selected provider and end-to-end
failure/recovery tests before enabling live events.

## 11. OWASP Top 10:2025 alignment

The OWASP Top 10 is an awareness baseline, not a substitute for threat modeling
or security testing.

| OWASP risk | Planned controls |
| --- | --- |
| A01 Broken Access Control | Server-side authorization on every operation; object-level checks; default-deny PostgreSQL and Storage RLS; authorization tests |
| A02 Security Misconfiguration | Environment separation; restrictive CSP/security headers; explicit grants and bucket policies; hardened preview and callback configuration |
| A03 Software Supply Chain Failures | Lockfile and dependency review; vulnerability alerts; secret scanning; minimal CI permissions; reviewed workflows |
| A04 Cryptographic Failures | Managed TLS; provider-managed encryption at rest; secret manager; secure cookies; encrypted backups; secret rotation |
| A05 Injection | Schema validation; parameterized database access; output encoding; no arbitrary HTML or unsafe dynamic SQL |
| A06 Insecure Design | Threat model; abuse cases; least privilege; upload/embed design; quotas, moderation, and livestream deferral |
| A07 Authentication Failures | Managed Auth; verified email; secure server sessions; throttled recovery/login; MFA for privileged accounts |
| A08 Software or Data Integrity Failures | Reviewed and pinned dependencies; verified webhook signatures; idempotency; trusted upload processing; database constraints |
| A09 Security Logging and Alerting Failures | Structured security/audit events; protected logs; redaction; retention; actionable alerts and incident process |
| A10 Mishandling of Exceptional Conditions | Explicit safe errors; timeouts and retry boundaries; idempotent mutations; partial-upload and provider-failure handling; no silent success fallback |

## 12. Reference documentation

- [OWASP Top 10:2025](https://owasp.org/Top10/2025/)
- [Next.js documentation](https://nextjs.org/docs)
- [Supabase: Server-side Auth for Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
