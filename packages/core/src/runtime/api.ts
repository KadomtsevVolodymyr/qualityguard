import { redact } from "../finding.js";
import { blocked, isHostAllowed, type RuntimeResult } from "./types.js";

export type HttpMethod = "GET" | "HEAD" | "OPTIONS" | "POST" | "PUT" | "PATCH" | "DELETE";
const safeMethods: readonly string[] = ["GET", "HEAD", "OPTIONS"];
export const maxRepeat = 30;

export interface HeaderExpectations {
  present?: string[];
  absent?: string[];
  matches?: Record<string, string>;
  notMatches?: Record<string, string>;
  anyOf?: Array<{ name: string; matches?: string }>;
}

export interface ApiCheck {
  name: string;
  ruleIds?: string[];
  method?: HttpMethod;
  path: string;
  headers?: Record<string, string>;
  body?: string;
  expectStatus?: number | number[];
  expectAnyStatus?: number;
  expectHeaders?: HeaderExpectations;
  maxMs?: number;
  repeat?: number;
  bodyContains?: string;
  bodyNotMatches?: string[];
  maxItems?: number;
}

export interface ApiSpec {
  baseUrl: string;
  allowExecute: boolean;
  allowHosts?: string[];
  allowMutating?: boolean;
  timeoutMs?: number;
  checks: ApiCheck[];
}

const maxBodyChars = 256 * 1024;

export const stackLeakPatterns: readonly string[] = [
  String.raw`\n\s+at\s+[^\n]+\(?[^\n]*:\d+:\d+\)?`,
  String.raw`node_modules[\\/]`,
  String.raw`Traceback \(most recent call last\)`,
  String.raw`\bat\s+[\w.$]+\([\w$]+\.java:\d+\)`,
  String.raw`SQLSTATE|syntax error at or near|ORA-\d{5}|SequelizeDatabaseError|PG::`,
  String.raw`(?:/Users|/home|/var/www|/app|/usr/src|[A-Z]:\\)[^\s"']*\.(?:js|ts|py|rb|php|java|go|cs)\b`
];

function failureReasons(check: ApiCheck, statuses: number[], headers: Headers, body: string, maxObservedMs: number): string[] {
  const reasons: string[] = [];
  const first = statuses[0];
  if (check.expectStatus !== undefined) {
    const list = Array.isArray(check.expectStatus) ? check.expectStatus : [check.expectStatus];
    if (first === undefined || !list.includes(first)) reasons.push(`status ${first ?? "none"} not in [${list.join(",")}]`);
  }
  if (check.expectAnyStatus !== undefined && !statuses.includes(check.expectAnyStatus)) {
    reasons.push(`no ${check.expectAnyStatus} in ${statuses.length} response(s) (statuses: ${[...new Set(statuses)].join(",")})`);
  }
  const h = check.expectHeaders;
  if (h) {
    for (const name of h.present ?? []) if (headers.get(name) === null) reasons.push(`header ${name} missing`);
    for (const name of h.absent ?? []) if (headers.get(name) !== null) reasons.push(`header ${name} present`);
    for (const [name, pattern] of Object.entries(h.matches ?? {})) {
      const v = headers.get(name);
      if (v === null) reasons.push(`header ${name} missing`);
      else if (!new RegExp(pattern, "i").test(v)) reasons.push(`header ${name}="${v.slice(0, 80)}" does not match /${pattern}/`);
    }
    for (const [name, pattern] of Object.entries(h.notMatches ?? {})) {
      const v = headers.get(name);
      if (v !== null && new RegExp(pattern, "i").test(v)) reasons.push(`header ${name}="${v.slice(0, 80)}" matches forbidden /${pattern}/`);
    }
    if (h.anyOf && h.anyOf.length > 0) {
      const ok = h.anyOf.some((c) => {
        const v = headers.get(c.name);
        return v !== null && (c.matches === undefined || new RegExp(c.matches, "i").test(v));
      });
      if (!ok) reasons.push(`none of [${h.anyOf.map((c) => c.name + (c.matches ? `~${c.matches}` : "")).join(", ")}] satisfied`);
    }
  }
  if (check.bodyContains !== undefined && !body.includes(check.bodyContains)) reasons.push(`body does not contain "${check.bodyContains}"`);
  for (const pattern of check.bodyNotMatches ?? []) {
    const m = new RegExp(pattern, "i").exec(body);
    if (m) reasons.push(`body leaks internals: "${m[0].replace(/\s+/g, " ").slice(0, 80)}"`);
  }
  if (check.maxItems !== undefined) {
    const count = itemCount(body);
    if (count !== undefined && count > check.maxItems) reasons.push(`${count} items returned, limit ${check.maxItems}`);
  }
  if (check.maxMs !== undefined && maxObservedMs > check.maxMs) reasons.push(`took ${maxObservedMs}ms, budget ${check.maxMs}ms`);
  return reasons;
}

function itemCount(body: string): number | undefined {
  try {
    const parsed: unknown = JSON.parse(body);
    if (Array.isArray(parsed)) return parsed.length;
    if (parsed && typeof parsed === "object") {
      for (const key of ["items", "data", "results", "records"]) {
        const v = (parsed as Record<string, unknown>)[key];
        if (Array.isArray(v)) return v.length;
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function runOne(spec: ApiSpec, base: URL, check: ApiCheck, timeoutMs: number): Promise<RuntimeResult> {
  const started = Date.now();
  const checkId = `api.${check.name}`;
  const ruleIds = check.ruleIds ?? [];
  const method = check.method ?? "GET";
  if (!safeMethods.includes(method) && spec.allowMutating !== true) {
    return blocked(checkId, ruleIds, `Refused ${method}: mutating methods require allowMutating=true`, started);
  }
  let target: URL;
  try {
    target = new URL(check.path, base);
  } catch {
    return blocked(checkId, ruleIds, `Invalid path: ${check.path}`, started);
  }
  if (target.origin !== base.origin) {
    return blocked(checkId, ruleIds, `Refused: path resolves to a different origin (${target.origin})`, started);
  }
  const repeat = Math.max(1, Math.min(maxRepeat, Math.floor(check.repeat ?? 1)));
  const statuses: number[] = [];
  let firstHeaders = new Headers();
  let firstBody = "";
  let maxObservedMs = 0;
  for (let i = 0; i < repeat; i++) {
    const t0 = Date.now();
    try {
      const init: RequestInit = {
        method,
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "user-agent": "qualityguard-runtime/1", ...(check.headers ?? {}) }
      };
      if (check.body !== undefined && method !== "GET" && method !== "HEAD") init.body = check.body;
      const res = await fetch(target, init);
      const text = method === "HEAD" ? "" : (await res.text()).slice(0, maxBodyChars);
      maxObservedMs = Math.max(maxObservedMs, Date.now() - t0);
      statuses.push(res.status);
      if (i === 0) {
        firstHeaders = res.headers;
        firstBody = text;
      }
    } catch (err) {
      const e = err as { name?: string; cause?: { code?: string } };
      if (e.name === "TimeoutError" || e.name === "AbortError") {
        return { checkId, ruleIds, state: "FAIL", evidence: `No response within ${timeoutMs}ms`, durationMs: Date.now() - started };
      }
      const code = e.cause?.code ?? e.name ?? "error";
      return blocked(checkId, ruleIds, redact(`Request to ${target.origin} failed (${code})`), started);
    }
  }
  const reasons = failureReasons(check, statuses, firstHeaders, firstBody, maxObservedMs);
  const summary = `${method} ${target.pathname}${target.search} x${repeat} -> ${[...new Set(statuses)].join(",")} in ${maxObservedMs}ms max`;
  return {
    checkId,
    ruleIds,
    state: reasons.length === 0 ? "PASS" : "FAIL",
    evidence: redact(reasons.length === 0 ? summary : `${summary}; ${reasons.join("; ")}`),
    durationMs: Date.now() - started
  };
}

export async function runApiChecks(spec: ApiSpec): Promise<RuntimeResult[]> {
  const started = Date.now();
  const refuseAll = (why: string): RuntimeResult[] =>
    spec.checks.map((c) => blocked(`api.${c.name}`, c.ruleIds ?? [], why, started));
  if (spec.allowExecute !== true) return refuseAll("allowExecute is not set; API checks were not run");
  let base: URL;
  try {
    base = new URL(spec.baseUrl);
  } catch {
    return refuseAll(`Invalid baseUrl: ${spec.baseUrl}`);
  }
  if (base.protocol !== "http:" && base.protocol !== "https:") return refuseAll(`Unsupported protocol ${base.protocol}`);
  if (!isHostAllowed(base, spec.allowHosts)) {
    return refuseAll(`Host ${base.hostname} is not allowed; add it to allowHosts to probe it explicitly`);
  }
  const timeoutMs = spec.timeoutMs ?? 10_000;
  const results: RuntimeResult[] = [];
  for (const check of spec.checks) results.push(await runOne(spec, base, check, timeoutMs));
  return results;
}

export interface StandardApiOptions {
  pagePath?: string;
  corsPath?: string;
  loginPath?: string;
  errorPath?: string;
  listPath?: string;
  maxPageSize?: number;
  https?: boolean;
  maxMs?: number;
}

export function standardApiChecks(options: StandardApiOptions = {}): ApiCheck[] {
  const page = options.pagePath ?? "/";
  const maxMs = options.maxMs;
  const timed = maxMs === undefined ? {} : { maxMs };
  const checks: ApiCheck[] = [
    {
      name: "csp-script-src",
      ruleIds: ["SEC-WEB-003"],
      path: page,
      expectHeaders: { matches: { "content-security-policy": "script-src" }, notMatches: { "content-security-policy": "unsafe-inline|script-src[^;]*\\s\\*(\\s|;|$)" } },
      ...timed
    },
    {
      name: "clickjacking",
      ruleIds: ["SEC-WEB-006"],
      path: page,
      expectHeaders: { anyOf: [{ name: "content-security-policy", matches: "frame-ancestors" }, { name: "x-frame-options" }] }
    },
    {
      name: "baseline-headers",
      ruleIds: ["SEC-WEB-007"],
      path: page,
      expectHeaders: { matches: { "x-content-type-options": "nosniff" }, present: ["referrer-policy"] }
    },
    {
      name: "cors-origin",
      ruleIds: ["SEC-WEB-005"],
      method: "GET",
      path: options.corsPath ?? page,
      headers: { origin: "https://qualityguard-probe.invalid" },
      expectHeaders: { notMatches: { "access-control-allow-origin": "^\\*$|qualityguard-probe\\.invalid" } }
    },
    {
      name: "rate-limit",
      ruleIds: ["SEC-API-001"],
      path: options.loginPath ?? "/login",
      repeat: maxRepeat,
      expectAnyStatus: 429
    },
    {
      name: "error-sanitization",
      ruleIds: ["SEC-API-004"],
      path: options.errorPath ?? "/api/items/not-a-valid-id",
      expectStatus: [400, 404, 422],
      bodyNotMatches: [...stackLeakPatterns]
    },
    {
      name: "pagination-limit",
      ruleIds: ["API-PAG-001"],
      path: `${options.listPath ?? "/api/items"}?limit=100000&per_page=100000&pageSize=100000`,
      expectStatus: [200, 400, 422],
      maxItems: options.maxPageSize ?? 100
    }
  ];
  if (options.https === true) {
    checks.push({
      name: "hsts",
      ruleIds: ["SEC-TLS-006"],
      path: page,
      expectHeaders: { matches: { "strict-transport-security": "max-age=(\\d{9,}|[2-9]\\d{7}|1[6-9]\\d{6}|155[6-9]\\d{4}|1555[2-9]\\d{3})" } }
    });
  }
  return checks;
}
