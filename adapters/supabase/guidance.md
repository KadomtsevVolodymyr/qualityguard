# Supabase guidance for QualityGuard

Verify API names, key formats and CLI options against current Supabase docs before reporting. Supabase is Postgres underneath: the postgresql adapter's rules also apply to `supabase/migrations`.

## Where the code lives
- Config: `supabase/config.toml`, `.env` with `SUPABASE_URL` and keys, `supabase/seed.sql`.
- Schema and policies: `supabase/migrations/*.sql` (`CREATE POLICY`, `ENABLE ROW LEVEL SECURITY`).
- Clients: `createClient(` from `@supabase/supabase-js`, `createServerClient` from `@supabase/ssr`, `supabase_flutter`.
- Edge Functions: `supabase/functions/<name>/index.ts` with `Deno.serve(`.
- Storage policies: `storage.objects` policies in migrations.

## Keys and secrets
- The anon / publishable key is designed for browsers and is not a secret. The service_role / secret key bypasses RLS: flag it in client bundles, mobile apps, or variables prefixed `NEXT_PUBLIC_`, `VITE_` or `EXPO_PUBLIC_`.
- Edge Functions and server code may use the service key; they must enforce authorization themselves.
- JWT secret and database password must not be committed.

## Row Level Security (core control)
- Every table in an exposed schema (`public` by default) needs `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`. Without RLS, anyone with the anon key can read or write subject to grants. This is the most common critical finding.
- Policies: `CREATE POLICY ... FOR SELECT|INSERT|UPDATE|DELETE TO authenticated USING (...) WITH CHECK (...)`. UPDATE needs `USING` (rows you may touch) and `WITH CHECK` (resulting rows).
- Use `auth.uid()` and `auth.jwt()`. Do not authorize on `raw_user_meta_data` (user-writable); use `app_metadata`.
- Avoid `USING (true)` on sensitive tables; check `TO anon` clauses for intent.
- Views run with the owner's privileges and can bypass RLS; use `WITH (security_invoker = true)` on Postgres 15+ or definer functions with a fixed `search_path`.
- `SECURITY DEFINER` functions in exposed schemas must set `SET search_path = ''` (or a fixed path) and validate arguments.
- Revoke default privileges from `anon` where not needed.
- Valid alternative: sensitive tables kept in a non-exposed schema and accessed only through Edge Functions or definer functions.

## Auth
- `supabase.auth.getUser()` validates the session with the server; `getSession()` reads local state and is not verified. Using `getSession()` alone for server-side authorization is a finding.
- Server rendering: use `@supabase/ssr` cookie handling; flag manual token copying into localStorage on server routes.
- Edge Functions: verify the caller's JWT before privileged work. Do not set `verify_jwt = false` in `config.toml` (`[functions.<name>]`) for private functions.
- Sign-up confirmation and password rules live in `config.toml` `[auth]`.
- Abuse controls on custom endpoints belong in Edge Functions or a gateway.

## Storage
- `storage.objects` policies keyed on `bucket_id` and `auth.uid()`-based paths (for example `(storage.foldername(name))[1]`). A public bucket exposes all objects.
- Set `file_size_limit` and `allowed_mime_types` on buckets.
- Use signed URLs with short expiry for private downloads.

## Edge Functions
- Validate request bodies (zod or manual checks) before using them in queries.
- Use the user-scoped client for user actions so RLS applies; use the service client only for documented admin paths.
- CORS headers explicit; do not reflect `Origin` blindly.
- Webhooks: verify signatures over the raw body (`await req.text()`), compare in constant time, dedupe by event id.
- Secrets via `Deno.env.get` and `supabase secrets set`; never hardcoded.
- Wall-clock limits apply; long jobs go to queues (pgmq or an external queue).

## Transactions and pooling
- supabase-js goes through PostgREST and has no multi-statement transactions. Implement the transaction in a Postgres function called via `supabase.rpc`, or use a direct driver server-side.
- Serverless connections use Supavisor transaction mode (port 6543); prepared statements and session state do not work there.
- Migrations: `supabase migration new` and `supabase db push`, reviewed in PRs; do not edit applied migrations.

## Logging and health
- Function `console` output appears in Supabase logs; do not log JWTs or personal data.
- Health endpoints return static status only.

## Realtime
- `postgres_changes` subscriptions respect RLS when enabled. Broadcast and presence channels carrying private data need authorization through `realtime.messages` policies.

## Common false positives
- `anon` key in frontend code: intended to be public.
- Tables in non-exposed schemas without RLS, accessed only through definer functions.
- Default local development keys printed by `supabase start`.
- Seed data with fake users.

## Verify against current docs
- Current key naming and `verify_jwt` defaults.
- Supported Postgres version and `security_invoker` view support.
