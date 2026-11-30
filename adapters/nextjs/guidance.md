# Next.js guidance for AI auditors

Scope: Next.js apps using the App Router (`app/`), the Pages Router (`pages/`), or both. Component-level React rules are in `../react/guidance.md`.

## Where the relevant code lives
- Config: `next.config.{js,mjs,ts}` (`headers()`, `i18n`, `env`, `images`), `middleware.ts` or the proxy file (check version), `instrumentation.ts`.
- App Router: `app/**/page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `route.ts` (API handlers), server actions in files marked `'use server'`.
- Pages Router: `pages/**`, `pages/api/**`, `_app.tsx`, `_document.tsx`, `_error.tsx`.
- Env: `.env*`, `process.env` reads in `app/**` and `lib/**`.

## Forms and validation
- Idiomatic: `<form action={serverAction}>` with a `'use server'` action that validates with zod or similar and returns field errors; `useActionState` and `useFormStatus` on the client. Pages Router: `onSubmit` and `fetch` to an API route.
- Server actions and route handlers are public HTTP endpoints. Each must validate input and check authorization itself.
- Search: `'use server'`, `useActionState`, `useFormStatus`, `formData.get(`, `z.object(`, `safeParse(`, `export async function POST`, `req.body`.
- Valid, do not report: client-side validation that is mirrored by server validation; `zod.safeParse` returning field errors to the same inputs.
- Report: a server action or route handler that trusts `formData` or `req.body` without validation; field errors not connected to inputs (see `react/guidance.md`).

## Focus management
- Next.js does not move focus on client navigation. Check whether the layout or template moves focus to the page heading or `main` (`tabIndex={-1}` plus `.focus()` in an effect).
- Search: `usePathname(`, `useEffect` with `pathname`, `tabIndex={-1}`, `.focus(`, `<dialog`, `showModal(`.
- Valid, do not report: native `<dialog>` modals; headless libraries (Radix, React Aria, Headless UI).
- Report: custom modals or drawers in `app/**` without focus trap or return; route change that leaves focus on a removed link (focus lost to `body`).

## Keyboard handling
- Same rules as React (`react/guidance.md`). Next.js adds nothing special; `next/link` renders a real `<a>`, so keyboard activation works.
- Search: `onKeyDown`, `addEventListener('keydown'`, `onClick` on non-interactive elements.
- Valid, do not report: `<Link>` and `<button>` elements; headless primitives.

## Routing, back and forward
- App Router: `useRouter()` from `next/navigation` (not `next/router`), `usePathname()`, `useSearchParams()` (needs a `<Suspense>` boundary for static rendering), `router.back()`, `redirect()`, `notFound()`, `permanentRedirect()`. Pages Router: `useRouter()` from `next/router`, `router.events`.
- Search: `from 'next/router'` inside `app/`, `router.back(`, `window.history.`, `beforeunload`, `useSearchParams(`, `redirect(`, `next/navigation`.
- Valid, do not report: `router.back()` with a fallback `router.push('/')` when there is no history; `redirect()` from `next/navigation` called outside `try/catch` (it throws by design).
- Report: `next/router` imported in App Router code (wrong context); `redirect()` inside a `try { } catch { }` that swallows it; `redirect` target built from unvalidated query params (open redirect, see `security-web-browser-defenses`); search params read in a client component without a Suspense boundary during static build.

## Error boundaries
- App Router: `error.tsx` (client component, receives `error` and `reset`) per segment; `global-error.tsx` for the root layout; `not-found.tsx`; `loading.tsx` for streaming states.
- `error.tsx` does not catch errors thrown in the same segment's `layout.tsx`; the parent segment's `error.tsx` does. Check the file tree before reporting.
- Pages Router: `_error.tsx` and `500.tsx`.
- Search: `error.tsx`, `global-error.tsx`, `not-found.tsx`, `reset`, `_error`, `ErrorBoundary`.
- Valid, do not report: a single root `global-error.tsx`; `error.tsx` at a route group level instead of each page.
- Report: `error.tsx` that renders `error.message` or `error.digest` as an unexplained code; no `global-error.tsx` and no root error handling; `error.tsx` without a way to recover (no `reset`).

## SSR, static rendering and hydration
- Server Components are the default in `app/`. Browser APIs (`window`, `localStorage`, `document`) are allowed only in files with `'use client'` and only inside effects or handlers, or behind a guard.
- `dynamic(() => import('…'), { ssr: false })` is the Pages Router pattern for browser-only components; App Router uses a client component.
- Mark server-only modules with `import 'server-only'`; this fails the build if a client component imports them.
- Search: `'use client'`, `'use server'`, `typeof window`, `window.`, `localStorage`, `dynamic(`, `ssr: false`, `server-only`, `cookies()`, `headers()`, `export const dynamic`.
- Valid, do not report: browser-only code inside `useEffect`; `suppressHydrationWarning` on `<html>` (required by `next-themes` style theme scripts).
- Report: request-time data (`cookies()`, `headers()`, `Date.now()`, `Math.random()`) used in a page that is intended to be static without a `dynamic` export; `'use client'` added to a large component tree only to read one value.

## Environment separation (client vs server secrets)
- Only variables prefixed `NEXT_PUBLIC_` are inlined into the client bundle. Any other `process.env.X` read in a client component is `undefined` at runtime, which often means a secret was moved to the client by mistake.
- Search: `process.env.`, `NEXT_PUBLIC_`, `env:` in `next.config`, `publicRuntimeConfig`, `serverRuntimeConfig`, `'use client'` files that import `lib/` server modules.
- Valid, do not report: `NEXT_PUBLIC_` values that are documented as public (publishable keys, public URLs); secrets used only in server components, actions, route handlers, or `server-only` modules.
- Report: `NEXT_PUBLIC_*` with names containing `SECRET`, `SERVICE_ROLE`, `PRIVATE`, `PASSWORD`; `env:` in `next.config` that copies a secret into the bundle; a client component importing a module that reads secrets; secrets in `.env` committed with real values.

## Cookies and storage
- Idiomatic: `cookies()` from `next/headers` (async in Next.js 15+) in server code; set with `httpOnly`, `secure`, `sameSite`, `path`. Route handlers use `NextResponse` with `cookies.set`.
- Search: `cookies().set`, `cookies.set(`, `httpOnly`, `sameSite`, `localStorage.`, `sessionStorage.`, `document.cookie`.
- Valid, do not report: `localStorage` for theme or locale; `cookies().get()` in a server component.
- Report: auth or refresh token written with `document.cookie` or to `localStorage`; auth cookie set without `httpOnly` or `secure`; `sameSite: 'none'` without a reason.

## Content Security Policy
- Next.js supports nonce-based CSP through middleware: generate a nonce per request, set `Content-Security-Policy` with `'nonce-…'` and pass the nonce to `<Script nonce>` and to `headers()`. Static header CSP is set in `next.config` `headers()`.
- Nonces make pages dynamic; static prerendering needs a hash-based policy or no nonce. Verify against current docs.
- Search: `Content-Security-Policy`, `script-src`, `'unsafe-inline'`, `'unsafe-eval'`, `nonce`, `headers()`, `dangerouslySetInnerHTML`, `next/script`.
- Valid, do not report: `'unsafe-inline'` for styles only, when documented; `dangerouslySetInnerHTML` fed by a sanitizer.
- Report: no CSP header for an app that renders user content; `script-src` with `'unsafe-eval'` in production; `Strict-Transport-Security` absent when HTTPS is required (check the hosting layer before reporting).

## Accessibility semantics
- Same rules as React. Next.js-specific: `next/image` requires `alt` (empty string for decorative); `next/font` does not affect semantics; `<Link>` needs text content or `aria-label`.
- Search: `<Image` without `alt`, `<Link` with only an icon child, `<html` without `lang`, `metadata` export without `title`.
- Valid, do not report: `alt=""` for decorative images; `lang` set in the root layout (`<html lang>`).
- Report: root layout without `lang`; `next/image` with `alt` missing; `<Link>` with icon-only content and no accessible name.

## Data fetching: loading and error states
- Idiomatic: Server Components `await` data; `loading.tsx` or `<Suspense fallback>` for loading; `error.tsx` for failures; `fetch` with `next: { revalidate }` or `cache` options; client data with TanStack Query or SWR.
- Search: `fetch(` in `app/**`, `revalidate`, `cache:`, `loading.tsx`, `error.tsx`, `getServerSideProps`, `getStaticProps`, `useSWR(`, `useQuery(`, `unstable_cache`.
- Valid, do not report: a `loading.tsx` at a segment that covers the fetch; SWR or TanStack Query error states.
- Report: `getServerSideProps` or a server component fetch with no error handling for a non-OK response (renders the success UI with empty data); no timeout on a server-side fetch that blocks rendering (see `net-timeouts-cancellation`); cached private data (`cache` with user cookies) without per-user keys.

## Internationalization
- Pages Router: `i18n` in `next.config` with `locales`, `defaultLocale`; `useRouter().locale`.
- App Router: no built-in i18n routing. Common pattern: `app/[lang]/…` segment, `middleware` to negotiate the locale, `<html lang={lang}>` in the root layout. Libraries: next-intl, next-i18next, Paraglide.
- Search: `i18n:` in `next.config`, `[lang]`, `locale`, `Accept-Language`, `useTranslations`, `getTranslations`, `<html lang`.
- Valid, do not report: strings kept in message files; `Intl` formatting with the current locale; locale detection by middleware.
- Report: `<html lang>` fixed to one language on a multi-language site; hard-coded strings in the UI with an i18n library present; dates formatted without a locale.

## Common false positives
- Files in `app/**` with `'use client'` that look browser-only but run only in effects.
- Server-only data files imported by server components only.
- `redirect()` calls that look swallowed but are outside the `try` block.

## Verify against current docs
Async request APIs (`cookies`, `headers`, `params`), middleware vs proxy file naming, `next/router` vs `next/navigation` usage, `'use cache'` directives, and CSP nonce behavior change between major versions. Confirm the installed version (`next` in `package.json`) before reporting.
