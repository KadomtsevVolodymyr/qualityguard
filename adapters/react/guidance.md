# React guidance for AI auditors

Scope: React DOM applications (Vite, Create React App legacy, custom bundlers). For Next.js see `../nextjs/guidance.md`.

## Where the relevant code lives
- Entry: `src/main.tsx` or `src/index.tsx` (`createRoot` / `hydrateRoot` call), `index.html` (`<html lang>`).
- Routes: `src/routes/**`, `src/pages/**`, router setup in `src/router.tsx` or `src/App.tsx` (`createBrowserRouter`, `<Routes>`).
- Forms: components containing `<form`, `useForm(`, `useActionState(`, `Formik`, `FormData`.
- Data: hooks using `fetch(`, `useQuery(`, `useSWR(`, `useLoaderData(`, `use(`; API clients under `src/api/**` or `src/lib/**`.
- Config: `vite.config.*`, `.env*`, `tsconfig.json`, `eslint.config.*` (look for `eslint-plugin-jsx-a11y`).
- Error UI: files named `*ErrorBoundary*`, `errorElement` in router config.

## Forms and validation
- Idiomatic: controlled inputs (`value` + `onChange`), `<form onSubmit>` with `event.preventDefault()`, or React 19 `<form action={fn}>` with `useActionState` and `useFormStatus`. Libraries: react-hook-form with a schema resolver (zod, yup, valibot).
- Search: `<form`, `onSubmit`, `handleSubmit`, `register(`, `useActionState`, `formState.errors`, `aria-invalid`, `aria-describedby`.
- Valid, do not report: native constraint attributes (`required`, `type="email"`, `pattern`, `minLength`) with `reportValidity()`; `noValidate` on the form when custom messages replace native ones; server field errors mapped back to inputs.
- Report: a form that submits without any server-side validation of the same rules (client validation alone is not a control; see `backend-input-validation`); error text not linked to its input (no `aria-describedby`, no `aria-invalid`); errors shown only by color.
- False positives: validation delegated to a shared `Field` component that already wires `aria-invalid`/`aria-describedby` (read the component before reporting).

## Focus management
- Idiomatic: `ref.current?.focus()` after an error or on mount of a dialog; move focus to the page `h1` (`tabIndex={-1}`) after client-side navigation; native `<dialog>` with `showModal()` (built-in trap, focus restored on close); headless libraries (Radix UI, React Aria, Headless UI) that trap focus and restore it.
- Search: `.focus(`, `tabIndex`, `autoFocus`, `inert`, `aria-modal`, `showModal(`, `FocusTrap`, `FloatingFocusManager`.
- Valid, do not report: focus handled by Radix/React Aria/Headless UI primitives; `autoFocus` on a search box that is the purpose of the page.
- Report: custom modal or drawer with `role="dialog"` and no focus move, no trap and no focus return; `autoFocus` on a form field inside a page that loads after the user started reading (moves focus unexpectedly); `outline: none` without a replacement focus style.

## Keyboard handling
- Idiomatic: native `<button>`, `<a href>`, `<input>` handle Enter/Space/Arrow keys already. For custom widgets, `onKeyDown` with `event.key` (not `keyCode`) and `event.nativeEvent.isComposing` guard for IME input.
- Global shortcuts: `useEffect` with `window.addEventListener('keydown', …)` and a cleanup `removeEventListener`.
- Search: `onKeyDown`, `onKeyUp`, `addEventListener('keydown'`, `keyCode`, `isComposing`, `onClick` on `div`/`span`/`li`.
- Valid, do not report: `onClick` on a `<div>` that is paired with `role`, `tabIndex` and a key handler, or delegated to a headless primitive.
- Report: clickable `div` with no key handler and no role; a shortcut that fires while focus is in a text input without a guard; Escape that cannot close an open overlay.

## Routing, back and forward
- Idiomatic: React Router data routers (`createBrowserRouter`, `RouterProvider`), `<Link>`, `useNavigate()`, `useBlocker` for unsaved changes, `ScrollRestoration`. Browser history is the source of back/forward.
- Search: `useNavigate(`, `navigate(-1)`, `history.back(`, `history.pushState`, `popstate`, `useBlocker`, `beforeunload`, `window.location.href =`.
- Valid, do not report: `window.location.href` for external or cross-origin URLs; hash routing when the project uses it consistently.
- Report: `navigate(-1)` as the only way back when the user may have opened the page directly (no history, leaves the app); unsaved form data lost on navigation with no `useBlocker` or `beforeunload` guard; client routes that do not update `document.title` or move focus.
- Verify: whether the router version provides `useBlocker` for the declared version.

## Error boundaries
- Idiomatic: class component with `static getDerivedStateFromError` and `componentDidCatch`, or `react-error-boundary` (`ErrorBoundary`, `fallbackRender`, `onError`, `resetErrorBoundary`). Route-level `errorElement`. React 19 `createRoot(el, { onCaughtError, onUncaughtError })`.
- Boundaries do NOT catch errors from event handlers, async code, or the boundary itself. These need `try/catch`, `.catch()` or a query library's error state.
- Search: `getDerivedStateFromError`, `componentDidCatch`, `ErrorBoundary`, `errorElement`, `onUncaughtError`, `unhandledrejection`, `window.onerror`.
- Valid, do not report: one top-level boundary plus route `errorElement`; `throwOnError` in TanStack Query routing errors to a boundary.
- Report: no boundary at all in an app with async routes; error fallback that displays `error.message` or stack traces to end users; async errors that leave a spinner forever with no error state.

## SSR and hydration
- Idiomatic: client-only app uses `createRoot`; SSR apps use `hydrateRoot` (usually via a framework). Browser-only values read in `useEffect` or behind `useSyncExternalStore` with a `getServerSnapshot`. Use `useId` for generated ids.
- Search: `hydrateRoot`, `renderToString`, `renderToPipeableStream`, `typeof window`, `Date.now(`, `Math.random(`, `localStorage` read during render, `suppressHydrationWarning`.
- Valid, do not report: `typeof window !== 'undefined'` inside an effect or event handler; `suppressHydrationWarning` on a timestamp that is intentionally client-rendered (verify the intent).
- Report: `Date.now()`, `Math.random()`, `window.innerWidth` or `localStorage` read directly in render in SSR code; `useState(localStorage.getItem(...))` that differs from the server markup.

## Environment separation (client vs server secrets)
- Everything in a Vite client bundle is public. Only `VITE_`-prefixed variables are exposed by `import.meta.env`; `import.meta.env.SSR` is available to split code. Legacy Create React App exposes `REACT_APP_*`.
- Search: `import.meta.env.`, `process.env.`, `REACT_APP_`, `VITE_` with words `SECRET`, `TOKEN`, `PRIVATE`, `PASSWORD`, `API_KEY`, `SERVICE_ROLE`, `PRIVATE_KEY`; `.env` files committed with real values.
- Valid, do not report: public identifiers (publishable keys, public API base URLs, analytics write keys documented as public); secrets referenced only in server code (loaders, actions, API routes, or modules that only the server imports).
- Report: a secret or privileged key in a `VITE_*`/`REACT_APP_*` variable or hard-coded in `src/`; a server SDK imported from a component.

## Cookies and storage
- Idiomatic: session tokens in `HttpOnly; Secure; SameSite` cookies set by the server; the browser code never reads them. `localStorage`/`sessionStorage` only for non-sensitive UI state.
- Search: `localStorage.setItem`, `sessionStorage.`, `document.cookie`, `js-cookie`, `Cookies.set`, `token`, `jwt`, `refresh`.
- Valid, do not report: theme, locale, layout preferences, unsent drafts in `localStorage`; storage access wrapped in `try/catch` (throws in private mode or when blocked).
- Report: access or refresh tokens in `localStorage` or `sessionStorage`; `document.cookie` used to set an auth cookie that needs `HttpOnly`; storage reads with no `try/catch` where the app must work without storage.

## Content Security Policy
- CSP is set by the server or host headers (`Content-Security-Policy`), or a `<meta http-equiv>` tag (no `frame-ancestors`, `report-uri`, or `sandbox` support in meta). Vite dev server does not set CSP by default.
- React escapes text by default. Risky: `dangerouslySetInnerHTML`, `href`/`src` built from user input (`javascript:` URLs), `eval`, `new Function`, inline `<script>` in `index.html`, runtime CSS-in-JS that needs a nonce.
- Valid, do not report: `dangerouslySetInnerHTML` fed by DOMPurify (verify the sanitizer is applied on the same string); CSS-in-JS libraries configured with a nonce.
- Report: `unsafe-inline` or `unsafe-eval` in `script-src` without a reason; user-controlled `href` without a scheme allowlist.

## Accessibility semantics
- Idiomatic: native elements first; `<label htmlFor>` (React uses `htmlFor`); `<main>`, `<nav>`, one `<h1>` per page; `alt=""` for decorative images; `aria-live` for async status messages.
- Search: `role=`, `aria-`, `<img` without `alt`, `htmlFor`, `<input` without a label, `<div onClick`, `eslint-plugin-jsx-a11y`.
- Valid, do not report: `alt=""` on decorative images; a labelled element using `aria-labelledby`; visually hidden labels (`sr-only`) that are real text.
- Report: icon-only buttons without accessible name; `role="button"` on elements without keyboard support; headings used for styling only.

## Data fetching: loading and error states
- Idiomatic: TanStack Query (`isPending`, `isError`, `error`, `refetch`), SWR (`isLoading`, `error`), router loaders (`useNavigation().state`, `useRouteError()`), React 19 `use()` inside `Suspense`.
- Hand-written `useEffect` fetches need an `AbortController` in cleanup and must ignore stale responses.
- Search: `fetch(`, `useEffect(`, `AbortController`, `isLoading`, `isError`, `.catch(`, `useQuery(`, `useSWR(`, `Suspense`.
- Valid, do not report: a query library that handles abort and stale responses; a loader whose error boundary shows an error.
- Report: fetch with no error branch (UI stays on loading); a request result set in state after unmount with no cancellation and no stale check; no timeout on a request that blocks the page (see `net-timeouts-cancellation`).

## Internationalization
- Idiomatic: `react-i18next` (`useTranslation`), `react-intl` (`FormattedMessage`, `useIntl`), Lingui; `Intl.DateTimeFormat`, `Intl.NumberFormat` with the active locale; `<html lang>` and `dir` set per locale.
- Search: hard-coded text in JSX, `toLocaleString(`, `toLocaleDateString(`, `lang=`, `dir=`, `useTranslation`, `FormattedMessage`.
- Valid, do not report: strings in tests, logs, code identifiers, and developer-only messages; `toLocaleString()` with an explicit locale argument.
- Report: user-visible strings concatenated from fragments; dates or currency formatted by hand; `<html lang>` fixed while the UI switches language.

## Common false positives
- Components wrapped by Radix, React Aria, Headless UI, or MUI/Chakra that provide focus and keyboard behavior.
- Validation or error wiring inside a shared `Field` or `FormControl` component.
- Secrets that are actually public keys (publishable keys, client IDs).

## Verify against current docs
React Router API names and `useBlocker` availability, React 19 APIs and `createRoot` error callbacks, and Vite `import.meta.env` rules change between versions. Confirm before reporting a version-specific gap.
