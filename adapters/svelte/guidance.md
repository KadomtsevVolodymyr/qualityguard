# Svelte and SvelteKit guidance for AI auditors

Scope: Svelte 4/5 components and SvelteKit 2 apps. Notes for SvelteKit are marked **SvelteKit**.

## Where the relevant code lives
- Components: `src/lib/**/*.svelte`, `src/routes/**/+page.svelte`, `+layout.svelte`, `+error.svelte`.
- Server code (**SvelteKit**): `+page.server.ts`, `+layout.server.ts`, `+server.ts` (API endpoints), `src/hooks.server.ts` (`handle`, `handleError`), `src/lib/server/**` (server-only by convention and by import rules).
- Client hooks: `src/hooks.client.ts` (`handleError`).
- Config: `svelte.config.js` (`kit.csp`, `kit.csrf`, `kit.adapter`), `vite.config.*`, `.env*`.
- Stores and state: `src/lib/stores/**`, `*.svelte.ts` rune modules.

## Forms and validation
- Idiomatic: plain `<form>` with `bind:value`; **SvelteKit:** form actions in `+page.server.ts` (`export const actions = { default: async ({ request }) => … }`) that return `fail(400, { errors })`, with `use:enhance` from `$app/forms` on the client. Validate with zod or valibot in the action.
- Search: `<form`, `bind:value`, `on:submit` / `onsubmit`, `use:enhance`, `export const actions`, `fail(`, `request.formData(`, `formData.get(`, `aria-invalid`, `aria-describedby`.
- Valid, do not report: client checks mirrored by action validation; `use:enhance` with a custom callback that re-renders errors.
- Report: an action that uses `formData.get()` values without validation; error messages not tied to fields; `+server.ts` POST handler that writes data without checks (see `backend-input-validation`).

## Focus management
- Idiomatic: `bind:this` plus `.focus()` after errors or when a dialog opens; native `<dialog>` with `showModal()`; headless libraries (Bits UI, Melt UI, Svelte Headless UI) that trap focus.
- **SvelteKit:** after client navigation, focus the page heading or `main`; `afterNavigate` is the hook for this.
- Search: `.focus()`, `bind:this`, `tabindex`, `autofocus`, `showModal(`, `afterNavigate`, `focus-trap`, `aria-modal`, `role="dialog"`.
- Valid, do not report: focus handled by Bits UI or Melt UI primitives; `autofocus` on the main field of a page.
- Report: custom `role="dialog"` overlay with no focus move or return; `{#if}` removal of the focused element with no focus target.

## Keyboard handling
- Svelte 5: `onkeydown` attribute (lowercase, runes mode); Svelte 4: `on:keydown`. Use `event.key`, and check `event.isComposing` for IME input.
- Native `<button>` and `<a href>` handle Enter and Space; `onclick` on `div` does not.
- Compiler a11y warnings (`a11y_click_events_have_key_events`, `a11y_no_static_element_interactions`) indicate this gap. Do not suppress them without a reason.
- Search: `onkeydown`, `on:keydown`, `keyCode`, `isComposing`, `onclick` on `div`/`span`, `svelte-ignore a11y`.
- Valid, do not report: `onclick` on `<button>`; `svelte-ignore` with a written justification and a key handler elsewhere.
- Report: clickable `div` with no key handler and no role; global `window` listener added in `onMount` with no cleanup return.

## Routing, back and forward
- **SvelteKit:** file-based routing; `goto()` from `$app/navigation`; `beforeNavigate` (cancel with `cancel()`) for unsaved changes; `afterNavigate` for focus and analytics; `<a href>` links use the router.
- Browser history: `history.back()` or `window.history.`; SvelteKit handles popstate; `invalidate()` and `invalidateAll()` refresh data.
- Search: `goto(`, `beforeNavigate`, `afterNavigate`, `cancel(`, `history.`, `window.location`, `popstate`, `$app/navigation`, `redirect(`.
- Valid, do not report: `window.location.href` for external URLs; `redirect()` throws by design, so it must not be caught.
- Report: `goto` or `redirect` with a target from query params without validation (open redirect, see `security-web-browser-defenses`); `beforeNavigate` absent where a form has unsaved changes; `history.pushState` that bypasses SvelteKit state.

## Error boundaries
- Svelte has no component error boundary in the React sense. Errors in a child component propagate to the parent; use `try/catch` around async work and `svelte:boundary` (Svelte 5, with `failed` snippet) for render errors. Verify availability in the installed version.
- **SvelteKit:** `+error.svelte` per route segment (reads `page.error` and `page.status`), `handleError` in `hooks.server.ts` and `hooks.client.ts` for logging, `error()` and `redirect()` helpers for expected failures.
- Search: `svelte:boundary`, `failed`, `+error.svelte`, `handleError`, `error(`, `page.error`, `$app/stores` `page`, `unhandledrejection`, `window.onerror`.
- Valid, do not report: one root `+error.svelte` with `handleError` logging; `svelte:boundary` around a widget.
- Report: `handleError` that returns the raw error message or stack to the client; no `+error.svelte` in a SvelteKit app; async failures with no error state in the UI.

## SSR and hydration
- **SvelteKit:** pages are SSR by default. Use `export const ssr = false` or `csr = false` deliberately; `prerender` only for static content.
- Browser globals: import `browser` from `$app/environment` or check `typeof window` inside `onMount` or `$effect` (which run only in the browser). Module-level `window` access in `.svelte` script runs on the server.
- Data differing between server and client (`Date.now()`, `Math.random()`, `localStorage` in initial state) causes hydration mismatch.
- Search: `$app/environment`, `browser`, `dev`, `onMount`, `$effect(`, `typeof window`, `window.`, `localStorage`, `Date.now(`, `Math.random(`, `export const ssr`, `export const csr`, `prerender`.
- Valid, do not report: browser APIs in `onMount` or `$effect`; `if (browser)` guards.
- Report: `localStorage` read in a component's top-level script in SSR; `export const prerender = true` on a page that reads request cookies or user data.

## Environment separation (client vs server secrets)
- **SvelteKit:** `$env/static/private` and `$env/dynamic/private` are server-only (importing them in client code fails the build). `$env/static/public` and `$env/dynamic/public` expose only variables prefixed `PUBLIC_`.
- Plain Vite apps: only `VITE_`-prefixed variables reach the bundle through `import.meta.env`.
- Search: `$env/static/private`, `$env/dynamic/private`, `$env/static/public`, `$env/dynamic/public`, `PUBLIC_`, `VITE_`, `import.meta.env`, `process.env`, `$lib/server`.
- Valid, do not report: `PUBLIC_*` values that are publishable keys or public URLs; private env used only in `+page.server.ts`, `+server.ts`, hooks, or `$lib/server`.
- Report: secrets in `PUBLIC_*` or `VITE_*`; a `.svelte` or `.ts` file imported by a component that reads `$env/*/private` or `$lib/server` (move to a server load function); `process.env` in client code.

## Cookies and storage
- **SvelteKit:** `event.cookies.set(name, value, { path, httpOnly: true, secure: true, sameSite: 'lax' })` in server code; `event.cookies.get` on the server. Auth cookies are `httpOnly`.
- Client: `localStorage` and `sessionStorage` only for non-sensitive UI state, wrapped in `try/catch`.
- Search: `cookies.set(`, `cookies.get(`, `httpOnly`, `sameSite`, `localStorage`, `sessionStorage`, `document.cookie`, `browser` guard.
- Valid, do not report: theme or locale stored in `localStorage` in `onMount`; `cookies` calls in server files.
- Report: auth token in `localStorage` or `sessionStorage`; auth cookie set without `httpOnly`; `document.cookie` used to set auth state; `localStorage` read at module scope (fails during SSR).

## Content Security Policy
- **SvelteKit:** configure `kit.csp` in `svelte.config.js` with `mode: 'hash'` or `'nonce'` and directives. SvelteKit injects hashes or nonces for its own inline scripts; app-owned inline scripts must be covered. Verify option names against current docs.
- Svelte escapes `{value}` by default. Risky: `{@html …}`, `href={userValue}` with `javascript:` URLs, `eval`, `new Function`, `unsafe-inline` in `script-src`.
- Valid, do not report: `{@html}` fed by DOMPurify on the same value; `unsafe-inline` only in `style-src` when documented.
- Report: `{@html}` with user or API content and no sanitizer; `script-src` with `unsafe-inline` or `unsafe-eval` in production without a reason; CSP disabled in `kit.csp` for an app with user content.

## Accessibility semantics
- Native elements first; `<label>` wrapping or `for`; `alt=""` for decorative images; `<main>`, `<nav>`, one `<h1>` per page; `aria-live` for async status.
- **SvelteKit:** `<html lang>` is set in `src/app.html`; `%lang%` placeholder can be set in `hooks.server.ts` with `transformPageChunk`.
- Search: `role=`, `aria-`, `<img` without `alt`, `<input` without label, `onclick` on `div`, `app.html`, `lang=`, `transformPageChunk`, `svelte-ignore a11y`.
- Valid, do not report: `alt=""`; `aria-labelledby` pointing to visible text.
- Report: icon-only buttons with no name; `<html>` without `lang` in `app.html` with no runtime update; `svelte-ignore a11y_*` used to hide a real missing role or key handler.

## Data fetching: loading and error states
- Idiomatic: **SvelteKit:** `load` functions in `+page.ts` / `+page.server.ts` return data; `page.error` and `+error.svelte` for failures; `{#await}` blocks or `$derived` state for client fetches; `navigating` for loading indicators.
- Client libraries: TanStack Query for Svelte (`createQuery`), SWR-like stores.
- Search: `load(`, `fetch(`, `{#await`, `createQuery(`, `navigating`, `error(`, `status`, `AbortController`, `$effect(`.
- Valid, do not report: `{#await}` with `:catch` branch; `load` that throws `error()` handled by `+error.svelte`; `fetch` in `load` (SvelteKit passes a fetch that handles cookies).
- Report: `{#await}` with no `:catch` where failure shows nothing; client `$effect` fetch with no cancellation on re-run (stale result overwrites newer); `load` that catches errors and returns empty data as success; no timeout on a blocking request (see `net-timeouts-cancellation`).

## Internationalization
- Libraries: `svelte-i18n` (`$_`, `locale`), Paraglide (`m.key()` message functions, SvelteKit integration), `typesafe-i18n`.
- Format with `Intl.DateTimeFormat` and `Intl.NumberFormat` using the active locale. Set `<html lang>` and `dir` per locale.
- Search: `$_(`, `$t(`, `m.`, `paraglide`, `svelte-i18n`, `Intl.`, `toLocaleString(`, `lang=`, `dir=`, `transformPageChunk`.
- Valid, do not report: strings in tests and console; `toLocaleString` with explicit locale.
- Report: hard-coded UI strings with an i18n library present; `<html lang>` fixed while the UI switches language; dates formatted without the locale.

## Common false positives
- `window` or `document` in `onMount`, `$effect`, or inside `if (browser)`.
- Bits UI, Melt UI, or similar primitives that handle focus and keyboard.
- `$env/*/public` values that are meant to be public.
- Server modules under `$lib/server` that are only imported from server files.

## Verify against current docs
Svelte 5 rune and event attribute syntax, `svelte:boundary` availability, `$app/state` versus `$app/stores`, and `kit.csp` options change between releases. Confirm the installed `svelte` and `@sveltejs/kit` versions before reporting.
