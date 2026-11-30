# feature-coverage: rule instructions

Generated from the rule registry. Do not edit by hand.

## TQA-COV-001 Critical features have no test referencing them
high | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: A feature with branching production code and no test that references it is unprotected, however high the overall coverage number.
Checks:
  - Build a feature inventory from routes, screens and endpoints.
  - Map each critical feature to the tests that reference it.
Mode: ai-assisted. Look in: Feature folders and files named auth, login, signup, checkout, payment, billing, subscription, delete-account, export, permissions, upload, sync, onboarding; route tables in router files; endpoint definitions; grep of feature keywords across test directories
FAIL when:
  - Critical checkout code has branching logic and no test references its entry point
  - Account deletion endpoint has no referencing test
PASS/ACCEPT when:
  - Every critical feature maps to a test
  - Gaps recorded with owner and reason
  - Feature covered by an end-to-end flow referencing its route
  - Feature explicitly accepted as untested with an owner
Exceptions:
  - Features scheduled for removal with a documented date
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-001`

## TQA-COV-002 Interrupted flows are tested
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Users background the app, close the tab or lose the connection mid-operation, and the resulting half-done state is rarely tested.
Checks:
  - List multi-step operations (uploads, checkouts, onboarding, form submits).
  - Check for a test that interrupts each one and asserts a recoverable state.
Mode: ai-assisted. Look in: Upload and multipart code, checkout and onboarding flows, Flutter AppLifecycleState paused or detached handling, Android onStop and SavedStateHandle, iOS sceneDidEnterBackground, web beforeunload and visibilitychange handlers, Playwright page.close() in tests
FAIL when:
  - Upload has intermediate state and no test checks recovery after interruption
  - Form draft is lost on background and no test covers it
PASS/ACCEPT when:
  - Interruption tests assert recoverable state
  - Operation with no intermediate persisted state
Exceptions:
  - Single-request operations with no intermediate state
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-002`

## TQA-COV-003 Concurrent and racing requests are tested
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Two requests that update the same record or refresh the same token at once expose races that sequential tests never reproduce.
Checks:
  - Find shared records and token refresh paths that several requests can reach.
  - Check for a test with parallel calls.
Mode: ai-assisted. Look in: Token refresh with a shared Future, Promise or Lock, optimistic locking version columns, SELECT FOR UPDATE, Go sync.Mutex or goroutine tests, Kotlin coroutines with Mutex, Swift actors, Python asyncio.gather in tests, Promise.all in test setup
FAIL when:
  - Token refresh path has no parallel test although concurrent requests share it
  - Counter update has no concurrent test
PASS/ACCEPT when:
  - Parallel calls assert consistent final state
  - Lock or version column with its own conflict test
Exceptions:
  - Single-threaded tools with no shared state
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-003`

## TQA-COV-004 Failing network calls have negative tests
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Timeouts, 5xx responses and malformed bodies are where apps show blank screens, and happy-path tests never reach them.
Checks:
  - List outbound calls in the feature.
  - Check for tests that simulate timeout, server error and malformed body.
Mode: ai-assisted. Look in: Dio and http interceptors and error mapping, fetch and axios wrappers, URLSession error paths, Retrofit and OkHttp failure callbacks, MSW handlers returning 500 or delayed responses, requests or httpx mocks raising Timeout, Go http.Client Timeout
FAIL when:
  - Profile screen calls an API and no test covers the 500 response
  - Malformed JSON body path has no test
PASS/ACCEPT when:
  - Timeout, 5xx and malformed tests present per call
  - Shared client with its own tested failure mapping
Exceptions:
  - Internal calls with no user-visible result
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-004`

## TQA-COV-005 List screens are tested with empty, single and last-page data
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Empty lists, a single item and the last page of pagination produce different layouts and cursor logic that tests with a typical page never exercise.
Checks:
  - List collection views and paginated queries.
  - Check for tests with zero items, one item and a final partial page.
Mode: ai-assisted. Look in: ListView.builder, LazyColumn, FlatList, UITableView or List in SwiftUI, Compose LazyColumn itemsIndexed, pagination cursor or offset logic, limit and offset SQL, next_cursor fields, hasMore flags
FAIL when:
  - Pagination logic has no test for the last partial page
  - Empty-state widget has no test
PASS/ACCEPT when:
  - Empty, single and last-page cases asserted
  - Fixed-length list such as a static menu
Exceptions:
  - Lists that are always fixed length
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-005`

## TQA-COV-006 Permission-denied and offline states are tested on device features
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Camera, location and notification features that the user denies or that run offline have distinct screens that developers rarely test.
Checks:
  - List device features requested by the app.
  - Check for tests that deny the permission or go offline and assert the fallback.
Mode: ai-assisted. Look in: Flutter permission_handler, requestPermission, Permission.camera, geolocator, image_picker, connectivity_plus checks; iOS CLLocationManager authorization, AVCaptureDevice authorization; Android ActivityResultContracts for permissions and ConnectivityManager
FAIL when:
  - Camera screen has no denied-permission test
  - Offline sync screen has no offline test
PASS/ACCEPT when:
  - Denied and offline fallbacks asserted
  - Shared permission helper with its own denied-state tests
Exceptions:
  - Features that request no runtime permission and need no network
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-006`

## TQA-COV-007 Time-dependent behavior is tested at its boundaries
medium | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Expiry, retention and scheduling logic breaks at the exact boundary, at month ends and across daylight-saving changes, and tests with a fixed mid-month date never reach those cases.
Checks:
  - List time-dependent rules: expiry, trial end, retention, reminders, scheduled jobs.
  - Check for tests at the boundary and across month or DST changes.
Mode: ai-assisted. Look in: Date arithmetic: addMonths, DateTime.add, Duration, moment or date-fns add, Date.setMonth, java.time plusMonths, Calendar.add, pendulum, relativedelta, Swift Calendar.date(byAdding:), cron and scheduled-job definitions
FAIL when:
  - Subscription renewal uses addMonths with no month-end test
  - Expiry compared at day granularity with no boundary test
PASS/ACCEPT when:
  - Boundary, month-end and DST cases asserted
  - Elapsed-time-only logic in UTC with boundary tests
Exceptions:
  - Rules that use only elapsed time in UTC with no calendar arithmetic
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-007`

## TQA-COV-008 Denied-access scenarios are tested for each role and tenant
high | recommendation | fix risk low | autofix none | requires: automatedTests
Intent: Multi-tenant and role-based apps leak data when a user from another tenant or a lower role reaches a resource, and tests run only as the owner.
Checks:
  - List resources scoped by owner, role or tenant.
  - Check for tests run as a user without access that assert denial and no data leak.
Mode: ai-assisted. Look in: tenant_id, tenantId, organization_id, workspace_id filters, RLS policy tests, Firebase security rules tests, Supabase policy tests, role checks in route handlers, Rails scoped queries, Django get_queryset filters
FAIL when:
  - Invoice endpoint filters by tenant in code and no test calls it as another tenant
  - Admin-only export has no lower-role test
PASS/ACCEPT when:
  - Cross-tenant and lower-role denial tests present
  - Row-level security with its own cross-tenant tests
Exceptions:
  - Public resources with no scoping
Full procedure and acceptance criteria: `qualityguard rules explain TQA-COV-008`
