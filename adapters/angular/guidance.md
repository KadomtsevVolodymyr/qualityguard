# Angular guidance for AI auditors

Scope: Angular applications (standalone components or NgModules), optional `@angular/ssr`. AngularJS 1.x is out of scope.

## Where the relevant code lives
- Bootstrap: `src/main.ts` (`bootstrapApplication`), `src/app/app.config.ts` (`provideRouter`, `provideHttpClient`, `provideClientHydration`, `provideZonelessChangeDetection` on newer versions), `src/index.html` (`<html lang>`).
- Routes: `src/app/app.routes.ts`, `*.routes.ts` (lazy `loadComponent` / `loadChildren`), guards in `**/guards/**`.
- Components and templates: `**/*.component.ts` and `.html`. Forms in components importing `ReactiveFormsModule` or `FormsModule`.
- Data: `**/services/**`, interceptors in `**/interceptors/**`, `HttpClient` usage.
- SSR: `src/main.server.ts`, `server.ts`, `app.config.server.ts`.
- Environments: `src/environments/*.ts`, `angular.json` `fileReplacements`, `.env` read by build tooling.

## Forms and validation
- Idiomatic: Reactive forms (`FormGroup`, `FormControl`, `Validators`, `NonNullableFormBuilder`), with errors rendered next to fields. Template-driven forms (`NgModel`, `NgForm`) are valid for simple cases.
- Search: `FormGroup`, `FormControl`, `Validators.`, `ngModel`, `ngForm`, `(ngSubmit)`, `(submit)`, `aria-invalid`, `aria-describedby`, `updateOn`, `HttpErrorResponse`.
- Valid, do not report: `updateOn: 'blur'` or `'submit'` when the error is shown at submit; custom validators with `AbstractControl` that return error keys shown in the template.
- Report: form submit that calls the API without `Validators` and without server-side validation on the server (see `backend-input-validation`); error text not linked to its input; `(submit)` without `$event.preventDefault()` and without `ngSubmit` handling in a form that should not reload the page.

## Focus management
- Idiomatic: `@angular/cdk/a11y` for focus: `cdkTrapFocus` and `cdkFocusInitial` for dialogs, `FocusMonitor` to observe focus, `LiveAnnouncer` for status messages. Native `<dialog>` with `showModal()` is also valid. Angular Material dialogs trap focus and restore it.
- Route change: focus the page heading (`tabindex="-1"`, `.focus()` in `afterNextRender`) or the `main` landmark.
- Search: `cdkTrapFocus`, `cdkFocusInitial`, `FocusMonitor`, `LiveAnnouncer`, `.focus(`, `afterNextRender`, `tabindex`, `autofocus`, `MatDialog`, `showModal(`.
- Valid, do not report: `MatDialog` or CDK dialog components; `cdkTrapFocus` on overlays.
- Report: custom overlay with `role="dialog"` and no focus move, trap, or return; `outline: none` with no replacement focus style; status messages changed silently (no live region or `LiveAnnouncer`).

## Keyboard handling
- Use `(keydown.enter)`, `(keydown.escape)`, `(keydown.arrowdown)` template bindings or `KeyboardEvent.key`. Check `event.isComposing` for IME input.
- Native `<button>` and `<a [routerLink]>` handle Enter and Space. `(click)` on a `div` does not.
- Global shortcuts: `@HostListener('document:keydown', ['$event'])` is fine; check it is not left active on destroyed views.
- Search: `(keydown`, `(keyup`, `HostListener('document:keydown'`, `keyCode`, `isComposing`, `(click)` on `div`/`span`.
- Valid, do not report: `(click)` on `<button>`; `keydown.escape` paired with a close action; CDK `cdkListbox` or Material menus that handle arrow keys.
- Report: clickable `div` with no key handler and no role; global listener with no teardown when the component is a route that gets reused.

## Routing, back and forward
- Use `Router` with `provideRouter`. Guards: functional `CanActivateFn`, `CanMatchFn`, and `CanDeactivateFn` for unsaved changes. Use `withComponentInputBinding()` for route params as inputs when used.
- Back/forward: `Location.back()` or `history.back()` through `Location` (`@angular/common`), `withViewTransitions()` for transitions, `withInMemoryScrolling()` for scroll restoration.
- Search: `CanActivateFn`, `CanDeactivateFn`, `canActivate:`, `canMatch`, `Location.back(`, `history.back(`, `withInMemoryScrolling`, `router.navigateByUrl(`, `returnUrl`, `redirectTo`.
- Valid, do not report: `router.navigateByUrl` with a validated internal path; `window.location.href` for external URLs.
- Report: auth check only in the component template and not in a guard (protected content can render first); `returnUrl` or `redirect` query params used for navigation without validation (open redirect, see `security-web-browser-defenses`); a form with unsaved changes and no `CanDeactivateFn`.

## Error boundaries
- Angular has no component error boundary. Global handling: a custom `ErrorHandler` provided in `app.config.ts` (`{ provide: ErrorHandler, useClass: … }`), which catches errors from change detection, event handlers and lifecycle hooks.
- Async errors not in Angular's zone (or zoneless mode) need explicit `catchError` in observables, `try/catch` in `async` functions, or `window` `unhandledrejection`.
- Router errors: `withNavigationErrorHandler` (verify the name for the installed version) or `router.events` `NavigationError`.
- Search: `ErrorHandler`, `handleError(`, `catchError(`, `unhandledrejection`, `NavigationError`, `withNavigationErrorHandler`, `subscribe(` without an error callback.
- Valid, do not report: a single `ErrorHandler` provider plus `catchError` in the data service; `ErrorHandler` that forwards to a logger.
- Report: `subscribe(` with no error callback in a page that shows a spinner; no global `ErrorHandler` in a production app; `ErrorHandler` that shows `error.stack` to end users.

## SSR and hydration
- Use `isPlatformBrowser(PLATFORM_ID)` or `isPlatformServer(PLATFORM_ID)` for branching. Use `afterNextRender` for DOM work after render, not the constructor.
- Hydration: `provideClientHydration()` on the client; `withEventReplay()` is opt-in on versions where it is not default. Inject `DOCUMENT` instead of the global `document`.
- Avoid `Date.now()` or `Math.random()` in templates that render differently on server and client.
- Search: `isPlatformBrowser`, `isPlatformServer`, `PLATFORM_ID`, `afterNextRender`, `afterRender`, `provideClientHydration`, `withEventReplay`, `DOCUMENT`, `window.`, `document.`, `localStorage`, `Date.now(`, `Math.random(`.
- Valid, do not report: browser APIs in `ngOnInit` guarded by `isPlatformBrowser`; `afterNextRender` callbacks.
- Report: `window`, `document` or `localStorage` used in a constructor or template expression in an SSR app without a platform guard; `TransferState` absent where data is fetched twice.

## Environment separation (client vs server secrets)
- Files in `src/environments/` are compiled into the client bundle. Anything there is public.
- Server secrets belong in `server.ts` or server-only providers (`app.config.server.ts`), read from `process.env` on the server only.
- Search: `environment.ts`, `environment.prod.ts`, `process.env`, `apiKey`, `secret`, `token`, `privateKey`, `fileReplacements`, `app.config.server.ts`.
- Valid, do not report: public identifiers (publishable keys, public API base URLs, analytics write keys); server secrets read only in `server.ts`.
- Report: secret values in `environments/*.ts`; `process.env` or a secret in a component or service that ships to the browser.

## Cookies and storage
- Idiomatic: server sets `HttpOnly; Secure; SameSite` cookies; the client never reads auth cookies. Storage access is wrapped in a service with `try/catch`.
- Search: `localStorage`, `sessionStorage`, `document.cookie`, `ngx-cookie-service`, `Cookie`, `token`, `refresh`.
- Valid, do not report: theme or locale in `localStorage`; storage access guarded by `isPlatformBrowser` in SSR.
- Report: access or refresh token stored in `localStorage` or `sessionStorage`; `document.cookie` used for an auth cookie; storage calls with no guard in SSR (throws on the server).

## Content Security Policy
- Angular sanitizes bindings by default. Risky: `bypassSecurityTrustHtml`, `bypassSecurityTrustScript`, `bypassSecurityTrustUrl`, `bypassSecurityTrustResourceUrl`, `[innerHTML]` fed by unsanitized data, `eval`, `new Function`.
- Nonce: Angular reads a nonce from the `CSP_NONCE` token or the `ngCspNonce` attribute on the root element for inline styles and scripts it generates. Verify against current docs for the version in use.
- Valid, do not report: `bypassSecurityTrust*` on constant, developer-owned strings (verify the source); `DOMPurify`-sanitized HTML passed through `[innerHTML]`.
- Report: `bypassSecurityTrust*` on user or API data; `unsafe-eval` in `script-src` without a reason; `[href]` bound to user input without scheme allowlist.

## Accessibility semantics
- Native elements first; `<label for>` (`for` in templates); `alt` on `<img>` with `alt=""` for decorative images; `<main>`, `<nav>`, one `<h1>` per page.
- Angular Material and CDK components provide ARIA roles; check the attributes are not overridden.
- Search: `role=`, `aria-`, `<img` without `alt`, `<input` without label, `(click)` on `div`, `ariaLabel`, `[attr.aria-`.
- Valid, do not report: `alt=""`; Material components with their built-in labels.
- Report: icon-only buttons with no `aria-label`; `[attr.aria-hidden]="true"` on focusable content; `role="button"` without key support.

## Data fetching: loading and error states
- Idiomatic: `HttpClient` in services returning observables; components use `async` pipe with explicit loading and error states; signals with `resource()` or `httpResource()` (verify availability in the installed version); `catchError` mapping to a user-facing state.
- Search: `HttpClient`, `.subscribe(`, `| async`, `catchError(`, `timeout(`, `takeUntilDestroyed`, `resource(`, `httpResource(`, `loading`, `error`, `isLoading`.
- Valid, do not report: `async` pipe with `@if (data$ | async; as data)` and an `@else` error branch; `takeUntilDestroyed` cleanup.
- Report: `subscribe` with no error handling where the page then shows empty content as success; subscriptions that outlive the component (no `takeUntilDestroyed`, no `async` pipe); no timeout on a blocking request (see `net-timeouts-cancellation`).

## Internationalization
- Options: Angular built-in i18n (`i18n` attribute, `$localize`, `@angular/localize`, `LOCALE_ID`, `registerLocaleData`), `@ngx-translate/core` (`translate` pipe), Transloco.
- Date, number and currency pipes (`date`, `number`, `currency`) use `LOCALE_ID`; set `<html lang>` in `index.html` or update it at runtime.
- Search: `i18n`, `$localize`, `LOCALE_ID`, `registerLocaleData`, `| translate`, `transloco`, `| date`, `| currency`, `<html lang`.
- Valid, do not report: strings in tests and console; `$localize` tagged templates.
- Report: hard-coded UI text with an i18n library present; `LOCALE_ID` not set while the UI switches language; `<html lang>` fixed to one language.

## Common false positives
- `window` or `document` access inside `afterNextRender` or after `isPlatformBrowser` checks.
- Material or CDK components that handle focus and keyboard internally.
- `bypassSecurityTrust*` calls on compile-time constants reviewed by the team (still report if the source is data).

## Verify against current docs
Signals and `resource()` APIs, zoneless change detection, `withNavigationErrorHandler`, `@angular/ssr` provider names, and CSP nonce handling changed across recent majors. Confirm the installed `@angular/core` version before reporting.
