# web-ssr-hydration-routing: rule instructions

Generated from the rule registry. Do not edit by hand.

## WEB-SSR-001 Hydration mismatches avoided
high | conditional | fix risk moderate | autofix none | requires: serverRendering
Intent: Prevent broken interactivity.
Checks:
  - Check server and client render the same markup without nondeterministic values.
Mode: runtime. Look in: **/*.{tsx,jsx,vue,svelte,astro} | Date.now(), new Date(), Math.random(), crypto.randomUUID() inside render code | typeof window checks in render paths, localStorage or navigator reads during render | suppressHydrationWarning, useId, dangerouslySetInnerHTML
FAIL when:
  - Server-rendered markup reads Date.now, Math.random or a browser value directly during render
  - Hydration mismatch warning appears in the development console
PASS/ACCEPT when:
  - Server and client render identical markup and no hydration warning appears
  - Components marked client-only that are not part of server markup
  - suppressHydrationWarning on a single deliberate element (for example, a timestamp)
Runtime check: Load every server-rendered route in a development build, capture console messages, and confirm no hydration mismatch warnings.
Exceptions:
  - Intentionally client-only components.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-001`

## WEB-SSR-002 Browser APIs guarded in SSR
high | conditional | fix risk moderate | autofix none | requires: serverRendering
Intent: Prevent server crashes.
Checks:
  - Check window and document access is guarded or deferred.
Mode: ai-assisted. Look in: **/*.{ts,tsx,js,jsx,vue,svelte,astro} | window., document., localStorage., sessionStorage., navigator., matchMedia usage | typeof window and typeof document guards | dynamic import with ssr: false, client-only directives, use client module markers
FAIL when:
  - Top-level module code reads window, document or localStorage and runs during server render
  - Server render logs a ReferenceError for window or document
PASS/ACCEPT when:
  - Browser API calls run only in effects, event handlers or behind environment guards
  - Client-only modules loaded with ssr: false or client-only directives
  - Browser API calls inside event handlers, which only run in the browser
Runtime check: Start the server build and request each SSR route; confirm 200 responses and no ReferenceError in server logs.
Exceptions:
  - Client-only modules.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-002`

## WEB-SSR-003 Per-request state isolation
critical | conditional | fix risk high | autofix none | requires: serverRendering
Intent: Prevent cross-user data leaks.
Checks:
  - Check server-side stores are created per request, not module singletons.
Mode: ai-assisted. Look in: module-scope let or const holding mutable state in server-rendered code | singleton stores created at module scope: createStore, new Store, global caches | request handler or loader code that writes to module-scope variables | per-request context providers and request-scoped containers
FAIL when:
  - Module-scope store holds current user, session, cart or auth data and is written by request handlers
PASS/ACCEPT when:
  - User-specific state is created per request or stored in request-scoped context
  - Module-scope constants or caches that hold only static public data
  - Per-request context providers
Runtime check: Send two concurrent SSR requests authenticated as different users and confirm each response contains only its own user data.
Exceptions:
  - Static public data.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-003`

## WEB-SSR-004 Client-side routing handles 404
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Avoid blank pages.
Checks:
  - Check unknown routes render not-found with correct status.
Mode: runtime. Look in: catch-all route definitions: path '*', path '/*', [...slug] or [[...slug]] segments, catch-all in router config | not-found components and notFound() calls | status code configuration for not-found responses | static host rewrite rules for SPA fallbacks
FAIL when:
  - Unknown URL renders a blank page or silently redirects to the home page
  - Server-rendered response returns 200 for an unknown URL
PASS/ACCEPT when:
  - Unknown URL renders a not-found view and server-rendered responses return status 404
  - Single-route tools with no router
  - Client-only SPA on a static host that rewrites unknown paths to index.html, when the not-found view is still rendered
Runtime check: Request a random nonexistent path, confirm the not-found view renders, and check the HTTP status code with curl.
Exceptions:
  - Single-page tools with one route.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-004`

## WEB-SSR-005 History and scroll restoration correct
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Preserve navigation behavior.
Checks:
  - Check back and forward restore scroll and state.
Mode: ai-assisted. Look in: scrollRestoration, ScrollRestoration, scroll-restoration settings | window.scrollTo calls in route change code | router scroll options (scroll: false), history.pushState and popstate handlers | routing library configuration files
FAIL when:
  - Back navigation always lands at the top of a long page
  - Forward navigation keeps the previous scroll offset on a new page
PASS/ACCEPT when:
  - Back restores the saved scroll position and forward navigation resets to the top
  - Modal-only apps (per exceptions)
  - Framework default scroll restoration left enabled
Runtime check: Scroll a long list page, open a detail page, press back, and confirm the list position is restored; then navigate forward and confirm the new page starts at the top.
Exceptions:
  - Modal-only apps.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-005`

## WEB-SSR-006 Route changes manage focus and titles
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Keep navigation understandable.
Checks:
  - Check route changes update document title and move focus.
Mode: ai-assisted. Look in: document.title assignments, useTitle hooks, title in route metadata | generateMetadata, Helmet or Head title settings | route change effects keyed on pathname or router events | focus() calls and aria-live regions in layout components
FAIL when:
  - Document title stays the same across routes
  - Focus stays on the clicked link or is lost to body after navigation
PASS/ACCEPT when:
  - Route change updates the document title and moves focus to the page heading or main region
  - Single-route pages (per exceptions)
  - Framework route metadata that updates the title on navigation
Runtime check: Navigate between two routes using only the keyboard and check the document title and the focused element after each change.
Exceptions:
  - Single-route pages.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-006`

## WEB-SSR-007 Data fetching errors reach error boundary
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Avoid blank screens.
Checks:
  - Check fetch failures surface error boundaries.
Mode: ai-assisted. Look in: fetch, axios, useQuery, SWR calls in components and loaders | loader or load functions, getServerSideProps, getStaticProps | error.tsx, errorElement, ErrorBoundary components, onError handlers | catch blocks that set error state
FAIL when:
  - Promise rejection is unhandled and the view stays blank
  - Loader throws and no error route or boundary exists for that route
PASS/ACCEPT when:
  - Fetch failure renders an error UI through a boundary, error route or inline error state
  - Framework router that catches unhandled loader errors and renders a default error page
  - Components that show an explicit empty or error state
Runtime check: Return a 500 from a mocked API or block it in DevTools, load the page, and confirm an error UI renders.
Exceptions:
  - Frameworks with default error pages.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-007`

## WEB-SSR-008 Streaming and loading states provided
low | recommendation | fix risk trivial | autofix none | requires: webUi
Intent: Reduce perceived delay.
Checks:
  - Check loading skeletons or suspense are present.
Mode: ai-assisted. Look in: Suspense boundaries, loading.tsx, loading route files | Skeleton, Spinner, CircularProgress, isLoading, isPending flags | streaming or progressive render configuration
FAIL when:
  - Page shows blank content during a multi-second data wait with no indicator
  - Loading indicator never clears after an error
PASS/ACCEPT when:
  - A loading indicator or skeleton shows during data waits and is replaced by content or an error state
  - Static pages with no data wait
  - Framework-level loading UI for the route segment
Exceptions:
  - Instant static pages.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-008`

## WEB-SSR-009 Redirects avoid loops and use right status
medium | recommendation | fix risk low | autofix none | requires: webUi
Intent: Keep SEO and UX correct.
Checks:
  - Check redirects use 301 or 308 for permanent moves without chains.
Mode: ai-assisted. Look in: redirect(, permanentRedirect(, Response.redirect, res.redirect, RedirectResponse | redirects arrays in next.config, vercel.json redirects, netlify _redirects, nginx return 301 or 302 rules | status codes 301, 302, 307, 308 in redirect config
FAIL when:
  - A redirect loop exists
  - A redirect chain has three or more hops
  - A permanent move uses 302 or 307
PASS/ACCEPT when:
  - Each permanent move uses 301 or 308 with a single hop to the final URL
  - Temporary campaign redirects (per exceptions)
  - Intentional single-hop redirects
Runtime check: Run curl -sIL on each redirect source and confirm the status codes and the final URL, with no loop.
Exceptions:
  - Temporary campaign redirects.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-009`

## WEB-SSR-010 Environment variables not leaking secrets to client
critical | conditional | fix risk high | autofix none | requires: webUi
Intent: Protect secrets.
Checks:
  - Check only intended public env variables are exposed to client bundles.
Mode: ai-assisted. Look in: **/.env*, process.env, import.meta.env references in client-side files | public-prefix variables: NEXT_PUBLIC_, VITE_, REACT_APP_, PUBLIC_, NUXT_PUBLIC, runtimeConfig.public | bundler define or DefinePlugin config | secret-like names: SECRET, PRIVATE_KEY, SERVICE_ROLE, DATABASE_URL, API_KEY used in client code
FAIL when:
  - Secret-named variable is referenced in client code or given a public prefix
  - Secret value appears in built client assets
PASS/ACCEPT when:
  - Only intended public variables reach the client, and secrets are read only in server code
  - Publishable or public keys designed for client use (per exceptions)
  - Server-only modules that never reach the client bundle
Runtime check: Build the production bundle, search the output directory for known secret values and secret variable names, and confirm no matches.
Exceptions:
  - Public keys designed for client use.
Full procedure and acceptance criteria: `qualityguard rules explain WEB-SSR-010`
