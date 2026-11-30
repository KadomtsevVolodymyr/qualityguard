# Vanilla web guidance for AI auditors

Scope: static HTML, CSS, and JavaScript or TypeScript running in the browser without a UI framework, including PWAs with a service worker and web manifest. Framework apps are covered by their own adapters.

## Where the relevant code lives
- Pages: `**/*.html` (`<html lang>`, `<main>`, forms, `<dialog>`).
- Scripts: `src/**/*.{js,ts}`, `js/`, `scripts/`, bundles in `dist/` (inspect sources, not minified output). TypeScript config in `tsconfig.json`.
- Styles: `**/*.css`, `styles/`.
- PWA: `manifest.webmanifest` or `manifest.json`, `sw.js` / `service-worker.js` (often at site root for full scope), icons, `<link rel="manifest">`.
- Headers: `_headers` (Netlify, Cloudflare Pages), `vercel.json`, `firebase.json`, `nginx.conf`, `.htaccess`, server code that sets headers.
- Env: build-time replacements in bundler config (`vite.config.*`, `esbuild` `define`) and any `window.__CONFIG__` style inline config.

## Forms and validation
- Idiomatic: native constraint validation (`required`, `type`, `pattern`, `minlength`, `autocomplete`, `inputmode`), `checkValidity()` and `reportValidity()`, `setCustomValidity()` for custom rules; `FormData` for submission; `fetch` with `response.ok` checks.
- Search: `<form`, `addEventListener('submit'`, `preventDefault(`, `checkValidity(`, `reportValidity(`, `setCustomValidity(`, `new FormData(`, `aria-invalid`, `aria-describedby`, `novalidate`.
- Valid, do not report: `novalidate` with an equivalent custom validation that announces errors; server validation that repeats client rules.
- Report: a `submit` handler that posts data without any server-side validation (see `backend-input-validation`); error messages not linked to fields; `fetch` submit that ignores non-OK responses and shows success.

## Focus management
- Idiomatic: `<dialog>` with `showModal()` (focus is trapped and returned on close by the browser); `element.focus()` after errors; `tabindex="-1"` on the page heading for skip-link targets and route changes.
- Use `inert` on background content when a custom overlay is open (also prevents focus leaving).
- Search: `.focus(`, `showModal(`, `close(`, `tabindex`, `autofocus`, `inert`, `role="dialog"`, `aria-modal`, `focusin`, `keydown` with `Tab`.
- Valid, do not report: native `<dialog>` modals; custom traps that cycle `Tab` among the dialog's focusable elements and restore focus on close.
- Report: custom `role="dialog"` overlay with no focus move, no trap, and no focus return; `outline: none` on focusable elements with no replacement style.

## Keyboard handling
- Native `<button>`, `<a href>`, `<input>`, `<select>` handle keyboard operation. For custom widgets, handle `keydown` with `event.key` (not `keyCode`), `event.isComposing` for IME.
- Search: `addEventListener('keydown'`, `addEventListener('keyup'`, `keyCode`, `isComposing`, `onclick` on `div`, `addEventListener('click'` on `div`/`span`.
- Valid, do not report: click listeners on `<button>` or `<a>`; `keydown` listeners on `document` that check `event.target` for text fields before acting.
- Report: clickable `div` with no role and no key handler; global shortcut that fires while typing in inputs (no guard); Escape not closing an open custom overlay.

## Routing, back and forward
- Multi-page sites: normal navigation; back/forward are browser-handled and bfcache-eligible. Avoid `unload` listeners (they block bfcache); use `pagehide`.
- Single-page routing: `history.pushState` and `history.replaceState` with a `popstate` listener that renders the state from the URL; `hashchange` for hash routes.
- Search: `history.pushState(`, `history.replaceState(`, `popstate`, `hashchange`, `unload`, `beforeunload`, `pagehide`, `location.href =`, `location.assign(`, `location.replace(`.
- Valid, do not report: `location.href` assignment for external links; `beforeunload` for real unsaved changes (only when the form is dirty).
- Report: `popstate` not handled (back button shows stale content); `unload` listener that blocks back-forward cache with no reason; redirect targets read from query params and passed to `location.href` without validation (open redirect, see `security-web-browser-defenses`).

## Error boundaries
- No component boundary. Global handling: `window.addEventListener('error', …)` and `window.addEventListener('unhandledrejection', …)` for logging; `try/catch` around async work that updates the UI.
- Search: `addEventListener('error'`, `unhandledrejection`, `window.onerror`, `.catch(`, `try {`, `console.error`.
- Valid, do not report: a single global handler that logs and shows a generic message; `try/catch` that renders an error state.
- Report: async UI update with no error path (spinner stays forever); global handler that displays `error.stack` or raw messages to users; errors swallowed with an empty `catch {}` in a flow that must succeed.

## SSR and hydration
- Not applicable to plain static HTML. Applies if the project pre-renders markup and then runs scripts that replace it (prerendering, `template` cloning). Check that initial state does not depend on `localStorage` or `Date.now()` in a way that flashes or breaks layout.
- Search: `document.write(`, `innerHTML =` (rendering from storage), `localStorage` in top-level scripts, `Date.now(`, `Math.random(`.
- Valid, do not report: none needed for pure static pages.
- Report: top-level script that reads `localStorage` and rewrites the page before first paint (flash of wrong theme is a UX issue, not a security one).

## Environment separation (client vs server secrets)
- Everything in browser JavaScript is public, including values in `window.__CONFIG__`, bundles, and source maps. Build-time replacements (`define`, `import.meta.env.VITE_*`) embed their values in the bundle.
- Search: `import.meta.env.`, `process.env.`, `window.__`, `define:`, `apiKey`, `secret`, `token`, `password`, `PRIVATE`, `.env` files committed with values, `sourceMappingURL`.
- Valid, do not report: publishable keys, public client IDs, and public API base URLs; secrets referenced only in a server or build script that does not ship to the browser.
- Report: a private API key, client secret, or signing key in client code or `define`; source maps published with secrets in the sources.

## Cookies and storage
- Idiomatic: auth cookies set by the server with `HttpOnly; Secure; SameSite`. Client code never reads them. `document.cookie` can only write cookies without `HttpOnly`.
- `localStorage` and `sessionStorage` are readable by any script on the origin, so they are not a place for tokens.
- Storage can throw (private mode, blocked storage). Wrap access in `try/catch`.
- Search: `localStorage.setItem`, `sessionStorage.setItem`, `document.cookie =`, `indexedDB`, `token`, `jwt`, `refresh`, `try {` near storage calls.
- Valid, do not report: theme, language, or unsent form drafts in `localStorage` with `try/catch`; IndexedDB for offline data that is not a credential.
- Report: access or refresh token in `localStorage`, `sessionStorage`, or IndexedDB; `document.cookie =` for an auth cookie; storage calls with no `try/catch` in a flow that must work.

## Content Security Policy
- Set CSP as a response header in hosting config (`_headers`, `vercel.json`, server config). A `<meta http-equiv="Content-Security-Policy">` tag works for `script-src` and `style-src` but ignores `frame-ancestors`, `report-uri`, and `sandbox`.
- Use `script-src 'self'` with no inline scripts or `eval`. Move inline handlers (`onclick="…"`) into event listeners. Trusted Types (`require-trusted-types-for 'script'`) is an extra layer where supported.
- Risky: `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `setTimeout("string")`, `href` or `src` from user input (`javascript:` URLs), `postMessage` handlers without origin checks.
- Valid, do not report: `innerHTML` with a constant string or DOMPurify output (verify the same string is sanitized); `textContent` for user input.
- Report: user-controlled HTML inserted with `innerHTML` and no sanitizer; `script-src` with `'unsafe-inline'` or `'unsafe-eval'` with no reason; `message` event listener that acts on data without `event.origin` checks.

## Accessibility semantics
- Native elements first; `<label for>` or wrapping `<label>`; one `<h1>`; landmarks `<header>`, `<nav>`, `<main>`, `<footer>`; `alt=""` for decorative images; `aria-live` for status messages (add the region before updating it).
- Search: `role=`, `aria-`, `<img` without `alt`, `<input` without `<label>` or `aria-label`, `<div onclick`, `aria-live`, `<html` without `lang`.
- Valid, do not report: `alt=""`; `aria-labelledby` pointing to visible text; `role="presentation"` on layout tables with no data semantics.
- Report: `<html>` without `lang`; icon-only buttons with no accessible name; `role="button"` on a `div` without key support; `aria-hidden="true"` on focusable content.

## Data fetching: loading and error states
- Idiomatic: `fetch` with an explicit `response.ok` check, `AbortController` (or `AbortSignal.timeout(ms)`) for timeouts, and separate loading, empty, and error UI states.
- Service worker fetch handling must not serve stale private data without a policy (see PWA below).
- Search: `fetch(`, `response.ok`, `AbortController`, `AbortSignal.timeout(`, `.catch(`, `async function`, `XMLHttpRequest`, `aria-busy`.
- Valid, do not report: fetch wrapped in a helper that throws on non-OK responses; `aria-busy` during loading.
- Report: a `fetch` that does not check `response.ok` and renders the body as success; no timeout or abort on a blocking request (see `net-timeouts-cancellation`); a previous request's response overwriting a newer one.

## Internationalization
- Idiomatic: `<html lang="…">` and `dir="rtl"` per locale; `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.RelativeTimeFormat`, `Intl.PluralRules`; translation dictionaries loaded per locale.
- Search: `lang=`, `dir=`, `Intl.`, `toLocaleString(`, `innerHTML` with translated text, `data-i18n`, `i18next`.
- Valid, do not report: strings in `console` and tests; `toLocaleString` with an explicit locale.
- Report: user-visible strings concatenated from fragments; `<html lang>` fixed while the UI switches language; dates or prices formatted by hand; translated strings inserted with `innerHTML` from a translation file that a translator can edit (sanitize or use `textContent`).

## PWA and service worker
- Registration: `navigator.serviceWorker.register('/sw.js', { scope })`. Scope is limited to the script's path; a worker at `/assets/sw.js` controls only `/assets/`.
- Install and update: `install` event with `event.waitUntil(caches.open(…))` for precache; `skipWaiting()` and `clients.claim()` change activation behavior; `activate` should delete old caches by version name.
- Fetch handling: `self.addEventListener('fetch', …)` with `event.respondWith`. Do not cache responses that contain per-user data or `Authorization`-protected content by default; check `Cache-Control: private/no-store`. Opaque responses (`mode: 'no-cors'`) cannot be checked for status.
- Manifest: `name`, `short_name`, `start_url`, `display`, `icons` (192 and 512 px, maskable). `theme_color` and `background_color` are metadata, not security.
- Search: `navigator.serviceWorker`, `register(`, `skipWaiting(`, `clients.claim(`, `caches.open(`, `caches.match(`, `addEventListener('fetch'`, `respondWith(`, `Cache-Control`, `manifest.webmanifest`, `start_url`, `scope`.
- Valid, do not report: precache of versioned static assets; network-first strategy for HTML with a cache fallback; service worker absent when the app is not meant to be a PWA.
- Report: service worker caches authenticated API responses with no key separation (cross-user leak on shared devices); cache names not versioned so stale assets persist; `skipWaiting` with no user-facing reload strategy when a state change would be lost; `start_url` pointing to a page that requires auth and has no offline fallback (verify intent).

## Common false positives
- Static content read from the bundle that is not user input (`innerHTML` with developer constants).
- `window.addEventListener('error')` used only for logging and tested in the project.
- Public keys and client IDs in build-time config.

## Verify against current docs
Service worker lifecycle details, `<dialog>` behavior, CSP directives (`trusted-types`, `frame-ancestors`), and Permissions-Policy names change over time. Confirm browser target support before reporting a missing feature or polyfill.
