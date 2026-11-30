# auth-authorization-controls: rule instructions

Generated from the rule registry. Do not edit by hand.

## ATZ-ENT-001 Paid entitlements verified server-side
high | conditional | fix risk high | autofix none | requires: none | confirm: App sells paid features, subscriptions or in-app purchases
Intent: Purchases and subscription state must be verified on a trusted backend, not asserted by the client.
Checks:
  - Check receipt or entitlement validation location
  - Look for client-set premium flags that unlock server resources
Mode: ai-assisted. Look in: Receipt and purchase verification: verifyReceipt, validateReceipt, purchases.products.get, subscriptions.get, App Store Server API, Google Play Developer API, RevenueCat webhooks, Stripe webhooks, constructEvent | Client-set entitlement flags: isPremium, is_pro, hasSubscription, entitlement, unlocked, plan === 'pro' read from request or local storage
FAIL when:
  - Premium API accepts a client-sent isPremium or plan flag
  - Entitlement set only from the client purchase callback with no server validation
PASS/ACCEPT when:
  - Server checks receipt or provider webhook state before serving premium resources
  - Entitlement read from server-side state on each premium request
  - Managed entitlement provider whose verified state is queried by the backend
  - Client-side cosmetic unlocks that grant no server resource access
Runtime check: With a non-subscribed test account, call a premium endpoint directly with a client-side premium flag set; expect rejection.
Exceptions:
  - Purely local cosmetic unlocks
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-ENT-001`

## ATZ-ENT-002 Authorization re-evaluated for background and queued jobs
medium | recommendation | fix risk moderate | autofix none | requires: backgroundJobs
Intent: Jobs run later with elevated context may act for users no longer permitted.
Checks:
  - Check jobs record acting user and recheck permission at execution
  - Review service accounts used
Mode: ai-assisted. Look in: Job enqueue sites: enqueue, queue.add, .delay(, perform_async, Hangfire, Celery .apply_async, WorkManager enqueue, BGTaskScheduler submit | Job payloads carrying userId, tenantId, actorId or service credentials
FAIL when:
  - Queued job acts on a resource using enqueue-time user rights with no recheck
  - User-triggered job runs under a global admin service account
PASS/ACCEPT when:
  - Permission rechecked at execution time
  - Jobs scoped to the acting user's delegated authority
  - Job rechecks permission against current user state before acting
  - Short-lived queue with immediate execution in the same request
Exceptions:
  - System-initiated maintenance tasks
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-ENT-002`

## ATZ-FUN-001 Function-level authorization on privileged endpoints
critical | conditional | fix risk high | autofix none | requires: httpServer
Intent: BFLA happens when admin or role-restricted actions are reachable by ordinary users.
Checks:
  - Enumerate admin and role-gated routes and verify server-side role checks
  - Test low-privilege access to admin actions
  - UI-only hiding is not accepted as a control
Mode: ai-assisted. Look in: Role decorators and guards: @Roles, @Admin, requireRole, hasRole, isAdmin, role ===, permission checks, authorize( | Privileged paths: /admin, /internal, /manage, ban, impersonate, setRole, bulk delete
FAIL when:
  - Privileged handler with no role check
  - Role checked only in the UI or from a client-supplied header
PASS/ACCEPT when:
  - Every privileged route checks the server-side role before the action
  - Default-deny router for privileged paths
  - Route-level middleware or guard that checks the role before the handler
  - Gateway policy in configuration covering the route
Runtime check: Call each privileged endpoint with a non-admin token; expect 401 or 403 and no state change.
Exceptions:
  - Routes protected by a gateway policy whose configuration is evidenced
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-FUN-001`

## ATZ-FUN-002 Authorization centralized and deny-by-default
medium | recommendation | fix risk moderate | autofix none | requires: httpServer
Intent: Scattered ad hoc checks are inconsistently applied.
Checks:
  - Check for shared middleware, policies, or guards
  - Look for unauthenticated-by-default routers
Mode: ai-assisted. Look in: Shared guards: app.use(auth, @UseGuards, Depends(, authenticate, requireAuth, Route::middleware, permission classes, policy objects | Router mounts and per-route auth: router.get, app.get, @Get, path(, APIRouter, group prefixes
FAIL when:
  - Router mounted outside the auth middleware that serves sensitive handlers
  - Each handler implements its own check inconsistently with no shared layer
PASS/ACCEPT when:
  - A single guard covers all routes, and public routes are explicitly marked
  - Policy logic lives in one module
  - Global guard with an explicit public-route allowlist
  - Framework convention that enforces auth on all routes by default
Exceptions:
  - Small apps with consistent inline checks
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-FUN-002`

## ATZ-FUN-003 Client-side role checks are not the only protection
high | conditional | fix risk moderate | autofix none | requires: none | confirm: App shows or enables features based on a client-side role, plan or feature flag
Intent: Hidden buttons and routes are cosmetic; attackers call APIs directly.
Checks:
  - Compare UI gating with backend enforcement for each gated feature
  - Check feature flags that unlock paid or admin features
Mode: ai-assisted. Look in: Client gates: isAdmin, hasRole, canEdit, role ==, isPremium, featureFlag, flags.enabled, showIf admin | Server endpoints for the same features: API routes or RPC handlers named after the gated feature
FAIL when:
  - Admin button hidden in the UI while the API endpoint accepts any authenticated user
  - Premium flag read from client storage to unlock server data
PASS/ACCEPT when:
  - Every gated feature has a matching server check
  - Client flags carry no entitlement truth
  - Client gate that mirrors a server check on the endpoint
  - Rollout feature flag with no authorisation meaning
Runtime check: Call the API for a gated feature directly with a low-privilege token; expect rejection.
Exceptions:
  - UX-only gating for non-sensitive features
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-FUN-003`

## ATZ-OBJ-001 Object-level authorization on every resource by ID
critical | conditional | fix risk high | autofix none | requires: httpServer
Intent: BOLA and IDOR allow reading or changing other users records by swapping an ID.
Checks:
  - Verify each handler checks the caller owns or may access the referenced object
  - Test with another user's ID
Mode: ai-assisted. Look in: Routes with identifier parameters: /:id, /{id}, <int:pk>, req.params.id, findById, findOne({ id, get_object_or_404, .get(id= | Update and delete by ID: update where id, delete where id, destroy, remove(id)
FAIL when:
  - Handler returns a record by ID with no owner or access check
  - Update or delete by ID without verifying the caller owns the record
PASS/ACCEPT when:
  - Owner or access check runs per object before read or write
  - Unauthorised access returns 403 or 404
  - Ownership filter in the query itself, such as owner_id equal to the caller
  - Authorisation in a shared repository or policy layer that every handler calls
Runtime check: Authenticate as user A and read, update and delete an object owned by user B by ID; expect 403 or 404 and no change.
Exceptions:
  - Public resources by design
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-OBJ-001`

## ATZ-OBJ-002 Authorization applied to list, search, and export queries
high | conditional | fix risk moderate | autofix none | requires: httpServer, listEndpoints
Intent: Collection endpoints often forget the per-user filter present on single-object routes.
Checks:
  - Check list, search, report, and export handlers apply tenant or owner filters
  - Review bulk and batch endpoints
Mode: ai-assisted. Look in: List and search handlers: findAll, find({}), .all(), objects.all(), paginate, limit, offset, cursor, search(, query( | Export, report and bulk endpoints: /export, /report, /bulk, /batch, csv, xlsx, /stats, count(
FAIL when:
  - List endpoint queries the whole table with no owner or tenant filter
  - Count or stats endpoint counts records across all users
PASS/ACCEPT when:
  - Every list query is scoped to the caller
  - Aggregates computed over the scoped set
  - Filter applied in a shared query builder or repository scope
  - Row-level security enforcing ownership in the database
Runtime check: As user A, call every list, search and export endpoint; confirm no records owned by user B appear, including in counts.
Exceptions:
  - Admin endpoints with admin checks
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-OBJ-002`

## ATZ-OBJ-003 Tenant isolation enforced in multi-tenant data access
critical | conditional | fix risk high | autofix none | requires: multiTenant
Intent: Tenant IDs from clients must never be the sole basis for data scoping.
Checks:
  - Check tenant derived from authenticated identity, not request parameters
  - Review cache keys and background jobs for tenant context
Mode: ai-assisted. Look in: Tenant sources: tenantId, tenant_id, organizationId, orgId, workspaceId, req.params.tenant, X-Tenant-ID header, tenant subdomain parsing | Scoped data access: where tenantId, WHERE tenant_id, row-level security, CREATE POLICY, repository scopes, cache keys, object storage prefixes
FAIL when:
  - Tenant ID taken from a request parameter and used directly in queries
  - Cache key or file path without a tenant partition
PASS/ACCEPT when:
  - Tenant derived from the authenticated identity
  - Queries, caches and files partitioned by that tenant
  - Tenant resolved from the session or token and applied in a shared data layer
  - Row-level security enforcing tenant isolation
Runtime check: Authenticate as a tenant A user and request tenant B resources by changing the tenant parameter or header; expect rejection.
Exceptions:
  - Single-tenant deployments
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-OBJ-003`

## ATZ-OBJ-004 Identifiers are not relied on for secrecy
low | recommendation | fix risk low | autofix none | requires: httpServer
Intent: Unguessable IDs help but sequential IDs make enumeration trivial when checks fail.
Checks:
  - Check use of random or non-sequential public identifiers
  - Verify authorization does not depend on ID obscurity
Mode: ai-assisted. Look in: ID generation: uuid, uuidv4, cuid, nanoid, secrets.token_urlsafe, AUTO_INCREMENT, SERIAL, autoincrement, identity columns | Public URLs and links carrying IDs: /orders/{id}, shareable links, invoice or ticket numbers
FAIL when:
  - Sequential public ID with no authorisation check on the endpoint
  - Secrecy of a random token used as the only access control
PASS/ACCEPT when:
  - Non-sequential public identifiers where feasible
  - Authorisation enforced independently of ID format
  - UUID or random public identifiers used with per-object authorisation
  - Intentionally public resources with sequential identifiers
Exceptions:
  - Resources intentionally public
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-OBJ-004`

## ATZ-PRP-001 Mass assignment prevented
high | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Binding request bodies directly to models lets users set role, balance, or ownership fields.
Checks:
  - Check DTO or allowlisted fields on create and update
  - Test sending privileged fields
Mode: ai-assisted. Look in: Unfiltered binding: Model.create(req.body), Object.assign(model, body), ...req.body into ORM calls, ModelForm with fields '__all__', permit!, update(params), DTOs without whitelist | Allowlist mechanisms: class-validator whitelist, zod .strict(), Joi pick, permit(, serializer writable fields, Pydantic model fields
FAIL when:
  - Whole request body written to a user model including role or ownership fields
  - Update handler accepts any column name from the request
PASS/ACCEPT when:
  - Only allowlisted fields are written
  - Sensitive fields assigned server-side
  - Zod, Joi or Pydantic schema that defines writable fields
  - Strong parameters permit list
Runtime check: Send an update that sets role, isAdmin or ownerId in the body; confirm the stored value does not change.
Exceptions:
  - Internal admin tools with trusted users
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-PRP-001`

## ATZ-PRP-002 Responses expose only necessary properties
medium | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Excessive data exposure leaks hashes, internal flags, and other users data.
Checks:
  - Check serializers for explicit field selection
  - Search for returning entire DB entities
Mode: ai-assisted. Look in: Response serialisation: res.json(user), return user, JsonResponse(model), serializers with fields '__all__', toJSON(), to_dict(), ORM entities returned directly | Sensitive columns: password, passwordHash, password_hash, mfa_secret, internalNotes, is_admin, token, ssn
FAIL when:
  - Handler returns the full user entity including a password hash
  - Serializer uses all fields on a model that holds secrets
PASS/ACCEPT when:
  - Response schema lists fields explicitly
  - Sensitive columns excluded from responses
  - Explicit response DTO or serializer with allowlisted fields
  - Full record returned only from owner-scoped endpoints
Runtime check: Call user and account endpoints and check the JSON for password hashes, tokens, internal flags and other users' fields.
Exceptions:
  - Endpoints for the owner viewing own full record
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-PRP-002`

## ATZ-PRP-003 Property-level authorization for sensitive fields
high | conditional | fix risk moderate | autofix none | requires: httpServer
Intent: Different roles may see or edit different fields of the same object.
Checks:
  - Check per-role filtering of fields such as email, salary, or notes
  - Test partial updates with PATCH
Mode: ai-assisted. Look in: Field-level policies: fieldPolicy, visibleFields, writableFields, canEdit(field), role-based serializers or DTOs, serializer context | PATCH and partial update handlers: PATCH, partial update, update_fields, patch(, pick of updatable keys
FAIL when:
  - Salary or internal notes returned to every role
  - PATCH accepts a restricted field from a non-owner
PASS/ACCEPT when:
  - Field visibility depends on role and ownership
  - Unauthorised field writes are rejected
  - Field policy applied in a shared serializer or schema layer
  - Separate response or request DTO per role
Runtime check: As a non-admin user, send a PATCH that edits an admin-only field, then read the object as another role; expect rejection and filtered output.
Exceptions:
  - Uniform sensitivity objects
Full procedure and acceptance criteria: `qualityguard rules explain ATZ-PRP-003`
