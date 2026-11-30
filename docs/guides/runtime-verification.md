# Runtime verification

Rules with `audit.mode: runtime` report `NEEDS_RUNTIME_TEST` until a runtime check
exercises the running system. The runners in `packages/core/src/runtime/` execute
those checks when the tooling is present. Nothing is ever installed automatically,
and a missing tool yields `BLOCKED` with an instruction, never a fake `PASS`.

Every runner requires `allowExecute: true`. Without it, all results are `BLOCKED`.
All command output is truncated and passed through `redact`.

## Result model

`RuntimeResult { checkId, ruleIds, state: PASS | FAIL | BLOCKED, evidence, durationMs, partial? }`

`mapRuntimeResults(results, rules)` produces `AgentResult` entries:

- all results for a rule `PASS` and none partial: `PASS`
- any `FAIL`, any `BLOCKED`, or a partial `PASS`: `NEEDS_RUNTIME_TEST` (the reason says which)
- result rule IDs not present in the loaded rules are ignored

`partial` marks evidence that is real but heuristic (for example, "no horizontal
overflow" does not prove a whole responsive layout).

## Executable with no extra tools (Node only)

| Function | What it does | Rules |
| --- | --- | --- |
| `detectRuntimeTools()` | Version probes for playwright, node, flutter, adb, xcrun simctl, maestro, appium, lighthouse, axe. Read-only. | none |
| `runApiChecks(spec)` | Node `fetch` against `baseUrl`. | see below |

API safety rules:

- Only `localhost`, `127.0.0.1` and `::1` are probed. Any other host is refused unless listed in `allowHosts`.
- Redirects are not followed, and a path that resolves to another origin is refused.
- Only `GET`, `HEAD`, `OPTIONS` run. Other methods are `BLOCKED` unless `allowMutating === true`.
- `repeat` is clamped to 30 requests. `timeoutMs` defaults to 10 s.

`standardApiChecks(options)` builds these checks:

| Check | Rule | PASS when |
| --- | --- | --- |
| `csp-script-src` | SEC-WEB-003 | CSP has `script-src` without `unsafe-inline` or `*` |
| `clickjacking` | SEC-WEB-006 | `frame-ancestors` or `X-Frame-Options` present |
| `baseline-headers` | SEC-WEB-007 | `nosniff` and `Referrer-Policy` present |
| `cors-origin` | SEC-WEB-005 | foreign `Origin` is neither reflected nor answered with `*` (conservative: stricter than the rule, which only forbids it with credentials) |
| `rate-limit` | SEC-API-001 | at least one 429 within 30 requests to the login path |
| `error-sanitization` | SEC-API-004 | error status and no stack trace, SQL error or filesystem path in the body |
| `pagination-limit` | API-PAG-001 | oversized `limit` is rejected or capped at `maxPageSize` |
| `hsts` (https only) | SEC-TLS-006 | `max-age` is at least 15552000 |

Custom checks can also assert status, header present/absent/matches/notMatches/anyOf,
`bodyContains`, `bodyNotMatches`, `maxItems` and a latency budget `maxMs`.
A request that gets no response within `timeoutMs` is `FAIL`; a refused connection is `BLOCKED`.

## Requires Playwright (otherwise BLOCKED)

`runWebChecks(spec)` spawns a temporary Node script that resolves `playwright`
from `projectDir` (no static import). If it cannot be resolved, every check is
`BLOCKED` with:

`npm install --save-dev playwright && npx playwright install chromium`

If the package exists but Chromium cannot launch, the instruction is
`npx playwright install chromium`. Browser requests to non-allowed hosts are aborted.

| Check | Rule | Notes |
| --- | --- | --- |
| `keyboard-focus-visible` | ACC-FOC-002 | outline or box-shadow on each Tab stop; PASS is partial |
| `keyboard-no-trap` | ACC-FOC-004 | focus must advance |
| `keyboard-tab-order` | ACC-FOC-006, ACC-FOC-001 | no positive tabindex, no large upward jumps; PASS is partial |
| `dom-img-alt` / `dom-input-labels` / `dom-button-names` | ACC-SRD-003 / ACC-SRD-007 / ACC-SRD-001 | basic DOM checks, always run |
| `axe` | none | needs `axe-core` resolvable from the project (`npm install --save-dev axe-core`), else BLOCKED; FAIL on serious or critical violations |
| `responsive-overflow` | UI-LAY-007 | 320, 768, 1280 px horizontal overflow; PASS is partial |
| `offline-state` | UX-OFF-001 | dispatches an offline event and looks for offline or retry text; PASS is partial |
| `slow-network` | UX-OFF-007 | delays fetch/XHR 3 s and looks for a loading indicator; BLOCKED if the page makes none; PASS is partial |
| `console-errors` | none | console errors and page errors on load |
| `mixed-content` | none | http subresources on an https page; BLOCKED on http pages |

## Requires mobile tooling (otherwise BLOCKED)

- `runFlutterTests({ projectDir, allowExecute, integration?, deviceId?, timeoutMs? })`: runs `flutter test` or `flutter test integration_test`. BLOCKED when Flutter, `pubspec.yaml`, the test directory or (for integration tests) a device is missing. Default timeout 5 minutes, output capped at 64 KB.
- `runAdbChecks({ allowExecute, package, serial?, timeoutMs? })`: lists devices; with a connected device and a package name it launches the app, rotates to landscape and back, then sends HOME, runs `am kill`, relaunches and checks the process and crash log. It changes the device rotation setting temporarily and restores it. PASS is partial: restored UI state is not inspected. Rules: UI-LAY-006, MOB-PLT-006, LCY-RST-005. BLOCKED without adb, a device or a package.
- `listSimulators({ allowExecute })`: `xcrun simctl list devices available` only; it never boots or controls simulators.

maestro, appium, lighthouse and axe CLI are only detected; no runner drives them yet.
