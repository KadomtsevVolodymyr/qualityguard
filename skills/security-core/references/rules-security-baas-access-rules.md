# security-baas-access-rules: rule instructions

Generated from the rule registry. Do not edit by hand.

## SEC-BAS-001 Firestore and Realtime Database rules not open
critical | conditional | fix risk high | autofix none | requires: backendAsAService | confirm: Collections are not intentionally public
Intent: Rules such as allow read, write: if true expose the whole database to the internet.
Checks:
  - Review firestore.rules and database rules for unconditional access
  - Check rules deployed match repo
Mode: ai-assisted. Look in: firestore.rules, database.rules.json, storage.rules, firebase.json rules paths | Client code calling Firestore or Realtime Database directly: collection(, ref(, doc(, FirebaseFirestore, Firebase.database() | Firebase project config: .firebaserc, firebase.json, emulator settings
FAIL when:
  - allow write: if true or allow read, write: if true on a non-test collection
  - Writes allowed for unauthenticated users
  - Rules file in repo permits access that the deployed rules do not, or the reverse
PASS/ACCEPT when:
  - Each write checks request.auth.uid against document ownership or a role claim
  - Default deny rule present at the end of the match tree
  - Public read on a collection intentionally documented as public
  - Rules that delegate to custom claims or helper functions that check ownership
Human evidence needed: Firebase console Rules tab or firebase firestore:rules get output showing the deployed rules, with the timestamp of last deploy.
Exceptions:
  - Intentionally public read-only collections
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-001`

## SEC-BAS-002 Firebase Storage rules restrict access
high | conditional | fix risk moderate | autofix none | requires: backendAsAService
Intent: Open storage rules allow anyone to read, overwrite, or fill buckets.
Checks:
  - Review storage.rules for per-user paths and size and type constraints
Mode: ai-assisted. Look in: storage.rules at repo root or firebase.json storage section | Upload code: putFile, putData, ref().put, uploadBytes, UploadTask calls with path strings | Path construction using uid or user-provided names
FAIL when:
  - allow read, write: if true on any user data path
  - Write allowed without owner check or size or content-type constraint
PASS/ACCEPT when:
  - Write restricted to owner path with size and content-type limits
  - Default deny on paths not explicitly listed
  - Public read on a dedicated public-assets bucket or path
  - Server-only writes through Admin SDK
Exceptions:
  - Public marketing assets
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-002`

## SEC-BAS-003 Firebase rules validate data and ownership fields
medium | recommendation | fix risk moderate | autofix none | requires: backendAsAService
Intent: Rules should enforce schema and ownership, not just authentication.
Checks:
  - Check request.resource.data validation and uid checks on writes
  - Review role claims use
Mode: ai-assisted. Look in: firestore.rules and database.rules.json write expressions | Privileged fields: role, isAdmin, plan, balance, ownerId, verified, credits | Custom claims checks: request.auth.token.role and related helpers
FAIL when:
  - Client can write role, isAdmin, or balance fields
  - Create rule does not check ownerId equals auth uid
  - No type or key validation on a client-writable collection
PASS/ACCEPT when:
  - Update rule compares unchanged privileged fields with resource.data
  - Create rule checks owner and field types
  - Writes exclusively performed by Cloud Functions or Admin SDK with rules that deny client writes
  - Field validation delegated to a documented helper function
Exceptions:
  - Server-only writes via Admin SDK
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-003`

## SEC-BAS-004 Supabase tables have RLS enabled with policies
critical | conditional | fix risk high | autofix none | requires: backendAsAService
Intent: Tables in exposed schemas without RLS are readable and writable with the anon key.
Checks:
  - Check every exposed table has RLS enabled
  - Review policies for true conditions
Mode: ai-assisted. Look in: supabase/migrations/*.sql, schema.sql, and any CREATE TABLE statements | ALTER TABLE ... ENABLE ROW LEVEL SECURITY and CREATE POLICY statements | supabase/config.toml exposed schemas, and client code using supabase.from(...)
FAIL when:
  - Table in public schema with no RLS enable statement
  - CREATE POLICY ... USING (true) on a writable table
  - RLS enabled but zero policies, so the table is unreadable for clients
PASS/ACCEPT when:
  - RLS enabled and each policy keyed to auth.uid() or an auth role
  - anon has no write policy
  - Table in a non-exposed schema
  - Read-only public table with an explicit select policy for anon
Exceptions:
  - Tables intentionally public and read-only
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-004`

## SEC-BAS-005 Supabase service role key never in clients
critical | conditional | fix risk high | autofix none | requires: backendAsAService | confirm: Repository history may contain previously committed keys; confirm with a human if searching history is out of scope
Intent: The service role key bypasses RLS and equals full database access.
Checks:
  - Search client code, mobile builds, and public env for service_role keys
Mode: ai-assisted. Look in: grep targets: service_role, SUPABASE_SERVICE_ROLE_KEY, sb_secret_, eyJ JWTs with role service_role | Client env files: .env, .env.local, app.config, Info.plist, build.gradle, Dart --dart-define, next.config, vite.config (VITE_ or NEXT_PUBLIC_ prefixes) | Mobile and web bundles and committed config files
FAIL when:
  - service_role key or secret key literal in a Swift, Kotlin, Dart, JS, or TS client file
  - NEXT_PUBLIC_ or VITE_ variable holding the service key
PASS/ACCEPT when:
  - Only the anon or publishable key appears in client code
  - Service key referenced only from server modules
  - Key read from a server secret store or CI secret at runtime in a Supabase Edge Function or backend service
  - Placeholder value in .env.example
Exceptions:
  - Server-side functions
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-005`

## SEC-BAS-006 Supabase and Postgres policies use WITH CHECK for writes
medium | recommendation | fix risk moderate | autofix none | requires: backendAsAService
Intent: Update policies without WITH CHECK let users reassign rows to others.
Checks:
  - Review INSERT and UPDATE policies for WITH CHECK clauses
  - Check security definer functions
Mode: ai-assisted. Look in: supabase/migrations/*.sql with CREATE POLICY ... FOR INSERT, FOR UPDATE, FOR ALL | SECURITY DEFINER functions: CREATE FUNCTION ... SECURITY DEFINER | Postgres RLS policies in schema.sql and seed files
FAIL when:
  - UPDATE policy with USING (auth.uid() = user_id) and no WITH CHECK, allowing user_id to be reassigned
  - SECURITY DEFINER function without SET search_path
  - SECURITY DEFINER function that does not verify the caller
PASS/ACCEPT when:
  - UPDATE policy has WITH CHECK (auth.uid() = user_id)
  - Definer functions set search_path and validate auth.uid()
  - Read-only policies with no write command
  - Policies generated by a reviewed tool that emits WITH CHECK
Exceptions:
  - Read-only tables
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-006`

## SEC-BAS-007 Backend as a service enforces app attestation or abuse controls
low | optional | fix risk low | autofix none | requires: backendAsAService | confirm: Service handles only low-risk public data
Intent: App Check or equivalent reduces unauthorized client use of backend resources.
Checks:
  - Check App Check enforcement or comparable attestation for sensitive services
Mode: manual. Look in: Firebase App Check usage in client code: initializeAppCheck, AppCheck, FirebaseAppCheck, debug provider, DeviceCheck, Play Integrity | Debug token files and env entries: debug token, APP_CHECK_DEBUG_TOKEN | Backend enforcement config in firebase.json or Cloud console settings
FAIL when:
  - Debug App Check provider or debug token included in a release build
  - High-cost callable functions with no App Check or equivalent attestation and no gateway control
PASS/ACCEPT when:
  - App Check enforced on Firestore, Functions, and Storage with production provider
  - No debug tokens in release configuration
  - Equivalent attestation such as Play Integrity or DeviceCheck enforced for the same services
  - Abuse controls enforced at a gateway with documented config
Human evidence needed: Firebase console App Check page showing enforcement state per service and the provider per app, plus a release build's debug-provider setting.
Exceptions:
  - Low-risk public data
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-007`

## SEC-BAS-008 Cloud functions and serverless endpoints authenticate callers
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Publicly invokable functions bypass client-side checks.
Checks:
  - Check auth verification and authorization in each callable or HTTP function
  - Review unauthenticated invoker settings
Mode: ai-assisted. Look in: Cloud Functions: functions/ directory, exports.* onCall, onRequest, https.onRequest, https.onCall | AWS Lambda handlers and API Gateway configs with authorizer: NONE | Vercel or Netlify functions under api/ or netlify/functions, Supabase Edge Functions under supabase/functions
FAIL when:
  - onRequest function performs writes with no token or signature check
  - Public invoker on a function that reads or changes user data
  - Authorization check missing after authentication
PASS/ACCEPT when:
  - Each function calls verifyIdToken or equivalent before the action
  - Public functions are webhooks with HMAC or signature verification
  - Public webhook that verifies a provider signature before processing
  - Gateway authorizer that validates JWTs before the function runs
Exceptions:
  - Public webhooks with signature checks
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-008`

## SEC-BAS-009 Cloud storage buckets are not publicly listable
high | conditional | fix risk moderate | autofix none | requires: none
Intent: Public buckets leak user files and backups.
Checks:
  - Check bucket ACLs and policies for public access and listing
Mode: ai-assisted. Look in: Bucket policies in Terraform or CloudFormation: aws_s3_bucket_policy, aws_s3_bucket_public_access_block, Principal "*" | Storage ACL config: acl = public-read, allUsers, allAuthenticatedUsers | GCS and Azure configs: uniform bucket-level access, allUsers objectViewer, public container access
FAIL when:
  - Principal "*" with s3:ListBucket
  - allUsers granted objectViewer on a bucket that holds user uploads or backups
  - PublicAccessBlock disabled on a bucket with private data
PASS/ACCEPT when:
  - Block public access enabled on private buckets
  - Public bucket contains only assets and listing is denied
  - Public CDN bucket for static assets without listing permission
  - Public read on objects with listing denied, served through a CDN
Exceptions:
  - CDN assets by design
Full procedure and acceptance criteria: `qualityguard rules explain SEC-BAS-009`
