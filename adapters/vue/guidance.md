# Vue guidance for AI auditors

Scope: Vue 3 applications (Vite SPA) and Nuxt 3+ (notes marked **Nuxt**). React and other frameworks are covered by their own adapters.

## Where the relevant code lives
- Entry: `src/main.ts` (`createApp`, `app.use(router)`, `app.config.errorHandler`), `index.html` (`<html lang>`).
- Routes: `src/router/index.ts` (`createRouter`, `createWebHistory`, `beforeEach`, `scrollBehavior`).
- Components: `src/components/**/*.vue`, `src/views/**` or `src/pages/**`.
- Stores: `src/stores/**` (Pinia), `src/composables/**`.
- Nuxt: `nuxt.config.ts` (`runtimeConfig`, `routeRules`, `app.head`), `app/` or `pages/`, `layouts/`, `error.vue`, `server/api/**`, `server/middleware/**`.
- Env: `.env*`, `import.meta.env` in `src/**`, `useRuntimeConfig()` in Nuxt.

## Forms and validation
- Idiomatic: `v-model` on inputs, `@submit.prevent` on `<form>`, validation in a computed or composable, or libraries such as VeeValidate (`useForm`, `useField`) or FormKit. Nuxt: server routes in `server/api/**` validate with zod (or the project's validator) and return `createError({ statusCode: 400, data })`.
- Search: `@submit`, `.prevent`, `v-model`, `useForm(`, `useField(`, `defineRule`, `FormKit`, `readBody(`, `getValidatedQuery`, `z.object(`.
- Valid, do not report: VeeValidate or FormKit wiring that connects messages to fields; client checks mirrored by server validation.
- Report: a `server/api` handler that reads `readBody(event)` and writes to storage without validation; error messages not tied to inputs (`aria-describedby`, `aria-invalid`).

## Focus management
- Idiomatic: `ref` plus `.focus()` in `nextTick` after errors or when a dialog opens; `<dialog>` with `showModal()`; headless libraries (Reka UI, Headless UI for Vue, PrimeVue, Vuetify) that trap focus.
- Route change: move focus to the page `h1` (`tabindex="-1"`) in `afterEach` or the page's `onMounted`.
- Search: `.focus()`, `nextTick`, `tabindex`, `autofocus`, `showModal(`, `focus-trap`, `aria-modal`, `router.afterEach`.
- Valid, do not report: focus delegated to a component library dialog; `autofocus` on the main search field of a page.
- Report: custom overlay with `role="dialog"` and no focus move or return; `v-if` removal of the focused element without moving focus.

## Keyboard handling
- Use `@keydown.enter`, `@keydown.esc`, `@keydown.arrow-down` modifiers, or `event.key`. Check `event.isComposing` for IME input.
- Native `<button>` and `<a>` handle keyboard activation; `<div @click>` does not.
- Search: `@keydown`, `@keyup`, `@keydown.enter`, `keyCode`, `isComposing`, `@click` on `div`/`span`, `addEventListener('keydown'`.
- Valid, do not report: `@click` on a `<button>` or `<router-link>`; `@keydown.esc` paired with a close handler.
- Report: clickable `div` with no key handler and no role; global `keydown` listener added in `setup` and not removed in `onUnmounted`.

## Routing, back and forward
- Vue Router: `router.beforeEach` for auth and redirect guards; `onBeforeRouteLeave` in components for unsaved changes; `scrollBehavior` for scroll restoration; `router.onError` for chunk-load errors after deploy.
- Nuxt: `navigateTo()`, `definePageMeta({ middleware })`, `<NuxtLink>`, `router.back()` through `useRouter()`.
- Search: `beforeEach`, `beforeResolve`, `onBeforeRouteLeave`, `scrollBehavior`, `router.back(`, `window.history.`, `onError`, `navigateTo(`, `definePageMeta`.
- Valid, do not report: `router.push` to a validated internal path; `window.location` for external URLs.
- Report: auth check only in the component (not in a guard) so a direct URL shows protected content for a moment; `beforeEach` that never calls `next()` in all branches; open redirect from `route.query.redirect` used with `router.push` without validation (see `security-web-browser-defenses`); unsaved form data lost with no leave guard.

## Error boundaries
- Vue has no component-level boundary in the React sense. Use `onErrorCaptured` in a parent component (return `false` to stop propagation), `app.config.errorHandler` for global handling, and `window` `unhandledrejection` for async errors.
- Errors in async setup, event handlers, and watchers are not caught by `errorCaptured` unless the framework routes them; check `app.config.errorHandler` as the global catch.
- **Nuxt:** `error.vue` at the root for page errors; `throw createError({ statusCode, statusMessage })` in pages and server routes; `clearError()` to recover; `app.hook('vue:error')` for client reporting.
- Search: `onErrorCaptured`, `errorHandler`, `unhandledrejection`, `onerror`, `error.vue`, `createError(`, `clearError(`, `vue:error`.
- Valid, do not report: one `errorHandler` in `main.ts` plus `error.vue` in Nuxt.
- Report: no global error handler in a SPA; error UI that shows `err.stack` or raw messages; async component failures with no fallback UI (`<Suspense>` without an error path).

## SSR and hydration
- Vue SSR (Nuxt, or `vite-ssg`): `onMounted`, `watch` with `immediate` in `setup` are client-only; browser globals in `setup` run on the server too.
- Guard with `import.meta.env.SSR` (Vite) or `import.meta.client` / `import.meta.server` (Nuxt). Nuxt `<ClientOnly>` wraps browser-only UI.
- Data that differs between server and client (`Date.now()`, `Math.random()`, `window.innerWidth`, `localStorage` in `ref` initializers) causes hydration mismatch warnings.
- Search: `window.`, `document.`, `localStorage`, `Date.now(`, `Math.random(`, `import.meta.env.SSR`, `import.meta.client`, `ClientOnly`, `useState(` (Nuxt), `onMounted`.
- Valid, do not report: browser APIs inside `onMounted` or event handlers; `<ClientOnly>` around browser-only widgets.
- Report: `localStorage` read in a `ref()` initializer or `setup` body of an SSR app; `v-html` with server-rendered markup that depends on client state.

## Environment separation (client vs server secrets)
- Vite exposes only `VITE_`-prefixed variables through `import.meta.env`; everything in the bundle is public.
- **Nuxt:** `runtimeConfig` keys outside `public` are server-only; `runtimeConfig.public` is shipped to the browser. `useRuntimeConfig()` in components returns public values only on the client.
- Search: `import.meta.env.`, `VITE_`, `runtimeConfig`, `runtimeConfig.public`, `useRuntimeConfig(`, `process.env.`, `NUXT_`.
- Valid, do not report: publishable keys and public base URLs in `VITE_*` or `runtimeConfig.public`; secrets used only in `server/**` routes.
- Report: secret in `VITE_*` or `runtimeConfig.public`; `useRuntimeConfig().someSecret` read in a component; `process.env` read in a `.vue` file of the client bundle.

## Cookies and storage
- Idiomatic: server sets `HttpOnly; Secure; SameSite` cookies. **Nuxt:** `useCookie(name, { httpOnly, secure, sameSite })` is readable on the server and client; set `httpOnly: true` for auth cookies. Use `useState` for shared SSR state.
- Search: `localStorage`, `sessionStorage`, `document.cookie`, `useCookie(`, `httpOnly`, `useLocalStorage(` (VueUse), `pinia-plugin-persistedstate`.
- Valid, do not report: persisting theme, locale, or drafts in `localStorage`; storage calls wrapped in `try/catch`.
- Report: tokens in `localStorage` or Pinia state persisted to storage; `useCookie` for an auth token without `httpOnly`.

## Content Security Policy
- Set CSP in server or host headers. **Nuxt:** `routeRules` or a server middleware can set headers; nonce support depends on the Nuxt version. Verify against current docs.
- Vue escapes `{{ }}` by default. Risky: `v-html`, `innerHTML` via refs, `eval`, `new Function`, `:href` bound to user input (`javascript:` URLs), template compilation at runtime (requires `unsafe-eval` in some setups).
- Valid, do not report: `v-html` fed by DOMPurify on the same value; prebuilt templates (runtime compiler not needed).
- Report: `v-html` with user content and no sanitizer; `unsafe-eval` in `script-src` due to runtime template compilation when it is not required; `:href` from user input without scheme allowlist.

## Accessibility semantics
- Native elements first; `<label for>` (Vue uses `for` in templates); `<main>`, `<nav>`; `alt=""` for decorative images; `aria-live` for async messages. **Nuxt:** `<NuxtLink>` renders an `<a>`; `useHead` or `app.head` must set `lang` on `<html>`.
- Search: `role=`, `aria-`, `<img` without `alt`, `<input` without label, `@click` on `div`, `useHead(`, `app.head`, `htmlAttrs`.
- Valid, do not report: decorative `alt=""`; `aria-labelledby` pointing to visible text.
- Report: icon-only buttons with no name; missing `lang` on `<html>` in the entry or Nuxt head config; `role="button"` without key support.

## Data fetching: loading and error states
- Idiomatic: component-local `ref` flags for `loading` and `error`; `@tanstack/vue-query` (`isPending`, `isError`, `error`); **Nuxt:** `useFetch` and `useAsyncData` return `pending`, `error`, `status` and `refresh`; `<Suspense>` with `onErrorCaptured` for async setup.
- Search: `useFetch(`, `useAsyncData(`, `pending`, `error.value`, `useQuery(`, `isPending`, `fetch(`, `axios.`, `AbortController`, `onErrorCaptured`.
- Valid, do not report: `useFetch` where the template renders `error` and `pending`; TanStack Query error states.
- Report: request result rendered with no `error` branch (shows empty content as if it succeeded); fetch in `watch` without cancelling the previous request; no timeout (see `net-timeouts-cancellation`).

## Internationalization
- Libraries: `vue-i18n` (`useI18n()`, `$t`), `@nuxtjs/i18n` (**Nuxt**, `useI18n`, `localePath`, `switchLocalePath`).
- Use `Intl.DateTimeFormat` and `Intl.NumberFormat` (or `i18n.d`, `i18n.n`); set `<html lang>` and `dir` for each locale (Nuxt: `useHead({ htmlAttrs })`).
- Search: `$t(`, `t(`, `useI18n(`, `useHead(`, `htmlAttrs`, `toLocaleString(`, `i18n.d(`, `localePath(`.
- Valid, do not report: strings in `console` and test files; `toLocaleString` with explicit locale.
- Report: hard-coded user-visible strings with vue-i18n in the project; `lang` fixed to `en` while UI switches language; dates formatted by hand.

## Common false positives
- `window` access inside `onMounted` or an event handler, which is client-only and safe.
- Components from Vuetify, PrimeVue, Reka UI, or Headless UI that handle focus and keyboard themselves.
- `runtimeConfig` keys under `public` that are meant to be public.

## Verify against current docs
Nuxt major-version changes (directory layout, `useFetch` options, `runtimeConfig`), Vue Router guard signatures, and CSP nonce support in Nuxt change between versions. Confirm the installed `vue` and `nuxt` versions before reporting.
