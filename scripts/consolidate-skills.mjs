import { readdir, readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parse, stringify } from "yaml";

const root = resolve(new URL("..", import.meta.url).pathname);
const skillsDir = join(root, "skills");

const groups = {
  "quality-audit": { description: "Entry point for any QualityGuard audit: plans which global skills apply to a repository, applies the quality sufficiency policy, merges AI findings with deterministic results and builds the prioritized resolution plan. Use first when asked to audit, review release readiness or check overall quality of an app, web project or backend.", purpose: "Coordinate a complete audit across the global skills without loading the whole catalog.", topics: [] },
  "security-core": { description: "Audits application and API security: secrets, injection, TLS, browser defenses, API hardening, webhook integrity, backend-as-a-service access rules, supply chain and tenant isolation. Use when reviewing code, configuration or dependencies for exploitable weaknesses.", members: ["security-secrets-exposure", "security-injection-defense", "security-transport-tls", "security-web-browser-defenses", "security-api-hardening", "security-webhooks-integrity", "security-baas-access-rules", "supply-chain-dependencies", "tenant-isolation-and-cache-stores"] },
  "security-mobile": { description: "Audits mobile app security: exported components, deep link and WebView surfaces, secure storage, backups and release hardening on Android and iOS. Use when reviewing Flutter, React Native or native mobile projects for device-side weaknesses.", members: ["security-mobile-platform-surfaces", "security-mobile-secure-storage"] },
  "privacy-data-protection": { description: "Audits privacy: data minimization, consent and tracking, PII in logs, retention and deletion. Use when an app or service collects, stores or transmits personal data.", members: ["privacy-consent-and-tracking", "privacy-data-minimization", "privacy-pii-leakage-logging", "privacy-user-data-lifecycle"] },
  "auth-session-access": { description: "Audits authentication, sessions, OAuth and authorization controls. Use when a project has login, tokens, sessions, roles or protected resources.", members: ["auth-authorization-controls", "auth-credential-handling", "auth-oauth-federation", "auth-session-lifecycle"] },
  "ux-forms-input": { description: "Audits forms and text input behavior: keyboard dismissal and insets, keyboard types, autofill, validation feedback, duplicate submission and data preservation. Use when screens contain editable inputs.", members: ["ux-keyboard-experience", "ux-form-structure", "ux-form-validation", "ux-input-ergonomics"] },
  "ux-flows-states": { description: "Audits user flows and states: loading, empty, error and offline states, destructive actions, interrupted flows and lifecycle restoration. Use when reviewing everyday journeys and recovery behavior.", members: ["ux-async-states", "ux-offline-experience", "ux-destructive-actions", "ux-flow-completeness", "app-lifecycle-state"] },
  "ux-interaction-navigation": { description: "Audits gestures, touch interaction, back and navigation behavior and deep link handling. Use when reviewing navigation structure, back handling or touch conflicts.", members: ["ux-gestures-touch", "nav-back-navigation", "nav-structure", "dlk-deep-link-handling"] },
  "ui-visual-quality": { description: "Audits visual robustness: layout overflow, text truncation, dynamic type, overlays, media, theming and localization. Use when reviewing screens for clipped or unreadable content and long-content behavior.", members: ["ui-layout-robustness", "ui-media-motion", "ui-overlays-feedback", "ui-theming-localization", "loc-internationalization"] },
  "accessibility": { description: "Audits accessibility: screen reader semantics, focus and keyboard operation, contrast, touch targets and reduced motion for mobile and web. Use when reviewing inclusive access to existing screens.", members: ["a11y-focus-input", "a11y-screen-reader", "a11y-visual-design"] },
  "reliability-networking": { description: "Audits networking reliability: timeouts, cancellation, retries and idempotency, token refresh concurrency, pagination and cache staleness. Use when a client or service calls remote APIs.", members: ["net-timeouts-cancellation", "net-retry-backoff-idempotency", "net-token-refresh-concurrency", "net-pagination-realtime-cache"] },
  "performance-memory": { description: "Audits performance and resource handling: rendering and main-thread work, web vitals and bundle size, disposal of listeners, controllers and timers. Use when reviewing slowness, jank or leaks.", members: ["perf-rendering-main-thread", "perf-web-vitals-bundle", "mem-disposal-leaks"] },
  "data-storage-integrity": { description: "Audits local storage and data integrity: persisted state, validation, consistency and recovery. Use when a project persists user data on device or in application stores.", members: ["data-local-storage", "data-integrity-checks"] },
  "payments-subscriptions": { description: "Audits purchases, subscriptions and payment webhooks: purchase flow states, restore, server-side entitlement verification and disclosure. Use only when a project sells digital or physical goods. Fixes require approval.", members: ["pay-purchase-flow", "pay-webhooks-server-verification", "sub-entitlements-disclosure"] },
  "mobile-platform-quality": { description: "Audits mobile platform behavior: runtime permissions, process death, release configuration, manifests, push notification lifecycle and routing. Use for Flutter, React Native, iOS and Android projects.", members: ["mob-permissions-process-death", "mob-release-config-manifests", "ntf-permission-token-lifecycle", "ntf-routing-app-states"] },
  "web-platform": { description: "Audits web platform quality: SSR and hydration, routing, CSP, PWA, SEO metadata and error pages. Use for React, Next.js, Vue, Angular, Svelte and plain web projects.", members: ["web-ssr-hydration-routing", "web-csp-pwa-seo-errors"] },
  "backend-api": { description: "Audits backend and API quality: validation, error handling, resilience, jobs, REST, GraphQL, gRPC, WebSocket and webhook endpoints and API versioning. Use for services exposing APIs.", members: ["backend-error-handling", "backend-input-validation", "backend-jobs-and-messaging", "backend-resilience", "api-versioning-and-contracts", "rest-api-quality", "graphql-and-grpc-quality", "websocket-and-webhook-quality"] },
  "database-quality": { description: "Audits database quality: schema integrity, migration safety, queries and pooling for SQL and NoSQL stores. Use when a project owns a database schema or queries.", members: ["database-schema-integrity", "database-migration-safety", "database-query-and-pooling"] },
  "infrastructure-ci": { description: "Audits infrastructure and delivery: CI pipelines, GitHub Actions security, container images, Kubernetes workloads and cloud least privilege. Use when a repository contains pipeline or infrastructure definitions.", members: ["ci-pipeline-quality", "github-actions-security", "container-image-quality", "kubernetes-workload-quality", "cloud-iac-least-privilege"] },
  "production-readiness": { description: "Audits production readiness: observability, debug leftovers, environment separation, release management and rollback. Use before a release or when reviewing operational maturity.", members: ["observability-readiness", "production-readiness", "release-management"] },
  "test-quality-audit": { description: "Audits whether existing tests give meaningful regression protection: feature coverage, assertion strength, mocks, goldens, flakiness, mutation results and test integrity. Use for test reviews, PR audits and before accepting changes that touch tests.", members: ["test-quality-audit", "regression-and-test-quality"] },
  "store-apple": { description: "Audits Apple App Store submission readiness for the application code and configuration: privacy manifests, permissions, IAP, SDK requirements, account deletion and review readiness. Account and metadata items need human evidence. Never guarantees approval.", members: ["apple-privacy-manifests", "apple-app-technical-guidelines", "apple-sdk-upload-requirements", "apple-iap-subscriptions", "apple-account-data-policy", "apple-app-review-readiness"] },
  "store-google": { description: "Audits Google Play submission readiness for the application code and configuration: target API, data safety, permissions, billing, families, ads and account deletion. Console declarations need human evidence. Never guarantees approval.", members: ["google-play-target-api", "google-play-data-safety", "google-play-permissions-and-deception", "google-play-payments-and-ads", "google-play-families", "google-play-user-data-and-deletion"] }
};

const old = new Map();
for (const e of await readdir(skillsDir, { withFileTypes: true })) {
  if (!e.isDirectory()) continue;
  const text = await readFile(join(skillsDir, e.name, "SKILL.md"), "utf8");
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  const fm = parse(m[1]);
  old.set(e.name, { fm, rules: String(fm.metadata?.rules ?? "").split(/\s+/).filter(Boolean), dir: join(skillsDir, e.name) });
}

const assigned = new Set();
const aliases = {};
const built = [];
for (const [name, g] of Object.entries(groups)) {
  const members = g.members ?? [];
  const topics = members.map((m) => {
    const o = old.get(m);
    if (!o) throw new Error(`missing old skill ${m}`);
    assigned.add(m);
    const summary = String(o.fm.description).split(". Use ")[0].replace(/^Audits /, "").trim();
    aliases[m] = `${name}#${m}`;
    return { name: m, summary, rules: o.rules };
  });
  const union = [...new Set(topics.flatMap((t) => t.rules))];
  built.push({ name, g, topics, union });
}
for (const m of old.keys()) if (!assigned.has(m)) throw new Error(`unassigned skill ${m}`);

const stage = join(root, ".skills-stage");
await rm(stage, { recursive: true, force: true });
await mkdir(stage, { recursive: true });
for (const { name, g, topics, union } of built) {
  const dir = join(stage, name);
  await mkdir(dir, { recursive: true });
  if (topics.length > 0) await writeFile(join(dir, "topics.yaml"), stringify({ topics }, { lineWidth: 0 }));
  const index = topics.map((t) => `- \`${t.name}\` (${t.rules.length} rules): ${t.summary}. Rules: \`references/rules-${t.name}.md\``).join("\n");
  const isEntry = name === "quality-audit";
  const body = isEntry
    ? `# Quality audit (entry point)

## Purpose
Run a complete, proportionate QualityGuard audit. Find meaningful defects, accept valid implementations, and stop when nothing actionable remains.

## Scope
The repository you were pointed at. Never modify it unless the user explicitly asked for remediation.

## Applicability
Always applicable as the coordinator. It selects which global skills to load: run \`qualityguard plan <path>\` and load only the skills it lists.

## Audit workflow
1. Run \`qualityguard context init <path>\` if no project-context.yaml exists and review the unknown items with the user's answers or the code.
2. Run \`qualityguard plan <path> [--depth quick|standard|deep|release]\`. The plan lists applicable rules grouped by skill and topic, with a suggested model tier.
3. For each listed skill, read its SKILL.md, then only the topic rule files the plan names (\`references/rules-<topic>.md\`). Do not load other topics.
4. Audit each rule following \`references/audit-protocol.md\`. Prefer deterministic results already in the plan; do not redo them.
5. Return one JSON document per \`references/finding-format.md\` and run \`qualityguard audit <path> --agent-findings <file>\` to merge, verify evidence and produce the HTML report.
6. Resolve conflicting recommendations by the precedence in policies/cross-skill-coordination-policy.md before presenting the plan.

## Evidence requirements
Every FAIL needs file, line and a verbatim quote; fabricated evidence is downgraded automatically. A rule not inspected is UNVERIFIED, never PASS.

## False positives
Apply policies/quality-sufficiency-policy.md: different is not incorrect, valid alternatives are ACCEPTED, optional enhancements are not findings.

## Remediation constraints
Follow policies/modification-policy.md and policies/test-integrity-policy.md. Remediation is opt-in; use \`qualityguard fix\` (dry-run first) or the agent-ready tasks in remediation-plan.json.

## Acceptance criteria
policies/definition-of-done-policy.md is met, or the report states which criteria are open.

## Output format
Findings JSON, then the HTML report and remediation-plan.json produced by the CLI.
`
    : `# ${name.replace(/-/g, " ")}

## Purpose
${g.purpose ?? g.description.split(". Use ")[0]}.

## Scope
Only code, configuration and flows that already exist in the project. Do not add features, screens or dependencies to satisfy a rule.

## Applicability
Load only the topics relevant to the detected project. Each rule has \`requires\` capabilities and agent conditions; a rule whose capability is absent is NOT_APPLICABLE. Do not treat an installed dependency as proof that a feature is active.

Topics:
${index}

## Audit workflow
1. Open \`references/audit-protocol.md\` once, then only the topic rule files that apply (the plan from \`qualityguard plan\` names them).
2. For each rule follow its discover list and procedure; check valid equivalents and shared wrappers before reporting a missing behavior.
3. Record PASS, FAIL, ACCEPTED, NOT_APPLICABLE, UNVERIFIED, NEEDS_RUNTIME_TEST or NEEDS_MANUAL_REVIEW per rule.

## Evidence requirements
Every FAIL cites file, 1-based line and a verbatim quote. Runtime-only behavior is NEEDS_RUNTIME_TEST with the reproduction steps from the rule. Never invent evidence.

## False positives
Behavior provided by shared components, framework defaults, platform controls or an intentional product decision. Apply the quality sufficiency policy: report only meaningful, proportionate deficiencies.

## Remediation constraints
Smallest change that satisfies the acceptance criteria. Preserve business logic, navigation, design system, API contracts, schemas, authentication and payment behavior. No new dependencies. Never edit tests, goldens or snapshots to make checks pass.

## Acceptance criteria
The acceptance criteria of each touched rule hold, behavior outside the finding is unchanged, and the finding re-checks as resolved.

## Output format
JSON findings per \`references/finding-format.md\`.
`;
  const fm = { name, description: g.description, compatibility: "Read-only audit. Static analysis of source files; optional runtime checks in a local test environment.", metadata: { version: "0.2.0", rules: union.join(" ") } };
  await writeFile(join(dir, "SKILL.md"), `---\n${stringify(fm, { lineWidth: 0 }).trimEnd()}\n---\n\n${body}`);
}
await writeFile(join(root, "registries", "skill-aliases.yaml"), stringify(aliases, { lineWidth: 0 }));
console.log(`staged ${built.length} global skills; aliases ${Object.keys(aliases).length}`);
