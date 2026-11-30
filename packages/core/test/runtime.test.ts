import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRules } from "../src/index.js";
import {
  detectRuntimeTools, runApiChecks, standardApiChecks, runWebChecks, runFlutterTests, runAdbChecks, listSimulators,
  mapRuntimeResults, playwrightInstallInstruction
} from "../src/runtime/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

let server: Server;
let base = "";
let goodLoginHits = 0;
let echoHits = 0;
let probeHits = 0;

before(async () => {
  server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const p = url.pathname;
    const json = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(JSON.stringify(body));
    };
    const hardened = {
      "content-security-policy": "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer"
    };
    if (p === "/good/") {
      res.writeHead(200, { "content-type": "text/html", ...hardened });
      return void res.end("<html><body><h1>ok</h1></body></html>");
    }
    if (p === "/bad/") {
      res.writeHead(200, { "content-type": "text/html", "access-control-allow-origin": "*", "content-security-policy": "script-src 'self' 'unsafe-inline'" });
      return void res.end("<html><body><img src='x.png'><input type='text'><button></button></body></html>");
    }
    if (p === "/good/login") {
      goodLoginHits++;
      return goodLoginHits > 5 ? json(429, { error: "slow down" }, { "retry-after": "30" }) : json(401, { error: "invalid" });
    }
    if (p === "/bad/login") return json(401, { error: "invalid" });
    if (p === "/good/api/items/not-a-valid-id") return json(404, { error: "not found", requestId: "r-1" });
    if (p === "/bad/api/items/not-a-valid-id") {
      res.writeHead(500, { "content-type": "text/plain" });
      return void res.end("TypeError: x is undefined\n    at handler (/app/src/routes/items.js:42:13)\n    at node_modules/express/lib/router/layer.js:95:5");
    }
    if (p === "/good/api/items") return json(200, { items: Array.from({ length: 50 }, (_, i) => ({ i })) });
    if (p === "/bad/api/items") return json(200, Array.from({ length: 500 }, (_, i) => ({ i })));
    if (p === "/good/echo") {
      echoHits++;
      return json(200, { ok: true });
    }
    if (p === "/probe") {
      probeHits++;
      return json(200, {});
    }
    if (p === "/slow") return void setTimeout(() => json(200, { ok: true }), 300);
    if (p === "/hang") return;
    json(404, { error: "nope" });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

const byId = (results: Array<{ checkId: string }>, id: string) => {
  const found = results.find((r) => r.checkId === id);
  assert.ok(found, `missing result ${id}`);
  return found as (typeof results)[number] & { state: string; evidence: string; ruleIds: string[] };
};

test("hardened endpoint passes every standard API check", async () => {
  const results = await runApiChecks({
    baseUrl: base, allowExecute: true,
    checks: standardApiChecks({ pagePath: "/good/", loginPath: "/good/login", errorPath: "/good/api/items/not-a-valid-id", listPath: "/good/api/items" })
  });
  assert.equal(results.length, 7);
  for (const r of results) assert.equal(r.state, "PASS", `${r.checkId}: ${r.evidence}`);
  assert.deepEqual(byId(results, "api.rate-limit").ruleIds, ["SEC-API-001"]);
});

test("sloppy endpoint fails every standard API check", async () => {
  const results = await runApiChecks({
    baseUrl: base, allowExecute: true,
    checks: standardApiChecks({ pagePath: "/bad/", loginPath: "/bad/login", errorPath: "/bad/api/items/not-a-valid-id", listPath: "/bad/api/items" })
  });
  for (const r of results) assert.equal(r.state, "FAIL", `${r.checkId}: ${r.evidence}`);
  assert.match(byId(results, "api.error-sanitization").evidence, /leaks internals/);
  assert.match(byId(results, "api.cors-origin").evidence, /access-control-allow-origin/);
  assert.match(byId(results, "api.csp-script-src").evidence, /unsafe-inline/);
  assert.match(byId(results, "api.pagination-limit").evidence, /500 items/);
  assert.match(byId(results, "api.rate-limit").evidence, /no 429/);
});

test("hosts outside the allowlist are refused without any request", async () => {
  const results = await runApiChecks({ baseUrl: "http://example.com", allowExecute: true, checks: [{ name: "x", path: "/" }] });
  assert.equal(results[0]?.state, "BLOCKED");
  assert.match(results[0]?.evidence ?? "", /not allowed/);
  const other = await runApiChecks({ baseUrl: base, allowExecute: true, checks: [{ name: "x", path: "//example.com/x" }] });
  assert.equal(other[0]?.state, "BLOCKED");
  assert.match(other[0]?.evidence ?? "", /different origin/);
});

test("allowHosts can extend the allowlist explicitly", async () => {
  const results = await runApiChecks({ baseUrl: "http://localhost:1", allowHosts: ["localhost"], allowExecute: true, timeoutMs: 1000, checks: [{ name: "x", path: "/" }] });
  assert.equal(results[0]?.state, "BLOCKED");
  assert.match(results[0]?.evidence ?? "", /failed/);
});

test("mutating methods need allowMutating and the gate needs allowExecute", async () => {
  const refused = await runApiChecks({ baseUrl: base, allowExecute: true, checks: [{ name: "post", method: "POST", path: "/good/echo", body: "{}" }] });
  assert.equal(refused[0]?.state, "BLOCKED");
  assert.match(refused[0]?.evidence ?? "", /allowMutating/);
  assert.equal(echoHits, 0);
  const allowed = await runApiChecks({ baseUrl: base, allowExecute: true, allowMutating: true, checks: [{ name: "post", method: "POST", path: "/good/echo", body: "{}", expectStatus: 200 }] });
  assert.equal(allowed[0]?.state, "PASS");
  assert.equal(echoHits, 1);
  const gated = await runApiChecks({ baseUrl: base, allowExecute: false, checks: [{ name: "get", path: "/probe" }] });
  assert.equal(gated[0]?.state, "BLOCKED");
  assert.equal(probeHits, 0);
});

test("repeat is bounded to 30 requests", async () => {
  const before = probeHits;
  const results = await runApiChecks({ baseUrl: base, allowExecute: true, checks: [{ name: "burst", path: "/probe", repeat: 1000, expectStatus: 200 }] });
  assert.equal(results[0]?.state, "PASS");
  assert.equal(probeHits - before, 30);
});

test("latency budget and timeouts fail, refused connections are blocked", async () => {
  const slow = await runApiChecks({ baseUrl: base, allowExecute: true, checks: [{ name: "slow", path: "/slow", maxMs: 50 }, { name: "ok", path: "/slow", maxMs: 5000 }] });
  assert.equal(slow[0]?.state, "FAIL");
  assert.equal(slow[1]?.state, "PASS");
  const hang = await runApiChecks({ baseUrl: base, allowExecute: true, timeoutMs: 250, checks: [{ name: "hang", path: "/hang" }] });
  assert.equal(hang[0]?.state, "FAIL");
  assert.match(hang[0]?.evidence ?? "", /No response within/);
  const dead = await runApiChecks({ baseUrl: "http://127.0.0.1:1", allowExecute: true, timeoutMs: 1000, checks: [{ name: "dead", path: "/" }] });
  assert.equal(dead[0]?.state, "BLOCKED");
});

test("mapRuntimeResults turns results into AgentResult entries", async () => {
  const { rules } = await loadRules(resolve(root, "rules"));
  const good = await runApiChecks({ baseUrl: base, allowExecute: true, checks: standardApiChecks({ pagePath: "/good/", loginPath: "/good/login", errorPath: "/good/api/items/not-a-valid-id", listPath: "/good/api/items" }).slice(0, 3) });
  const mapped = mapRuntimeResults(good, rules);
  assert.deepEqual(mapped.map((m) => [m.ruleId, m.state]).sort(), [["SEC-WEB-003", "PASS"], ["SEC-WEB-006", "PASS"], ["SEC-WEB-007", "PASS"]]);
  const bad = await runApiChecks({ baseUrl: base, allowExecute: true, checks: standardApiChecks({ pagePath: "/bad/" }).slice(0, 1) });
  assert.equal(mapRuntimeResults(bad, rules)[0]?.state, "NEEDS_RUNTIME_TEST");
  const unknown = mapRuntimeResults([{ checkId: "x", ruleIds: ["NOPE-XXX-999"], state: "PASS", evidence: "e", durationMs: 1 }], rules);
  assert.equal(unknown.length, 0);
  const partial = mapRuntimeResults([{ checkId: "x", ruleIds: ["UI-LAY-007"], state: "PASS", evidence: "e", durationMs: 1, partial: true }], rules);
  assert.equal(partial[0]?.state, "NEEDS_RUNTIME_TEST");
});

test("detectRuntimeTools reports node and never throws for missing tools", async () => {
  const tools = await detectRuntimeTools();
  assert.deepEqual(tools.map((t) => t.name), ["playwright", "node", "flutter", "adb", "xcrun-simctl", "maestro", "appium", "lighthouse", "axe"]);
  const node = tools.find((t) => t.name === "node");
  assert.equal(node?.available, true);
  assert.match(node?.version ?? "", /^v\d+/);
});

test("web checks are gated, host-restricted, and BLOCKED with an install instruction without Playwright", async () => {
  const gated = await runWebChecks({ baseUrl: base, allowExecute: false });
  assert.ok(gated.every((r) => r.state === "BLOCKED"));
  const foreign = await runWebChecks({ baseUrl: "https://example.com", allowExecute: true });
  assert.ok(foreign.every((r) => r.state === "BLOCKED" && /not allowed/.test(r.evidence)));
  const emptyProject = await mkdtemp(join(tmpdir(), "qg-noplaywright-"));
  const results = await runWebChecks({ baseUrl: `${base}/bad/`, allowExecute: true, projectDir: emptyProject, timeoutMs: 15_000 });
  if (results.every((r) => r.state === "BLOCKED")) {
    assert.ok(results.every((r) => r.evidence === playwrightInstallInstruction || /browser could launch/.test(r.evidence)));
    assert.match(results[0]?.evidence ?? "", /npm install --save-dev playwright/);
  } else {
    assert.equal(byId(results, "web.dom-img-alt").state, "FAIL");
    assert.equal(byId(results, "web.dom-input-labels").state, "FAIL");
    assert.equal(byId(results, "web.dom-button-names").state, "FAIL");
  }
});

test("mobile runners are gated and report BLOCKED without project or tooling", async () => {
  const emptyProject = await mkdtemp(join(tmpdir(), "qg-flutter-"));
  const gated = await runFlutterTests({ projectDir: emptyProject, allowExecute: false });
  assert.equal(gated[0]?.state, "BLOCKED");
  const noProject = await runFlutterTests({ projectDir: emptyProject, allowExecute: true });
  assert.equal(noProject[0]?.state, "BLOCKED");
  assert.match(noProject[0]?.evidence ?? "", /pubspec\.yaml/);
  const adb = await runAdbChecks({ allowExecute: false });
  assert.equal(adb.length, 3);
  assert.ok(adb.every((r) => r.state === "BLOCKED"));
  const sim = await listSimulators({ allowExecute: false });
  assert.equal(sim.state, "BLOCKED");
  const simLive = await listSimulators({ allowExecute: true });
  assert.ok(simLive.state === "PASS" || simLive.state === "BLOCKED");
});
