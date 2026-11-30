# Authoring brief for rules, skills and sources

## Rule file (rules/<area>/<id-lowercase>.yaml, one atomic rule per file)
Required fields: id (`^[A-Z]{2,6}-[A-Z]{2,6}-\d{3}$`), version `1.0.0`, title, category, subcategory, status `active`,
classification (mandatory|conditional|recommendation|optional), severity (critical|high|medium|low|informational),
fixRisk (trivial|low|moderate|high|critical), autofix (none|conditional|safe), owner `qualityguard-core`, platforms[],
technologies[] (`universal` or specific), verificationMethods[] (static|runtime|manual|ai-assisted), implementationStatus
(`specified` or `manual-only` ONLY; validators do not exist yet), applicability{} (key: true/string/list, describing
the feature that must be present), intent, checks[], acceptanceCriteria[], exceptions[], falsePositiveIndicators[],
evidence.required[], remediation{preserveBusinessLogic,preserveDesignSystem,allowNewDependencies,requiresApproval},
references[{sourceId, section?, verifiedOn?}], optional dependsOn/conflictsWith/supersedes/regions/effectiveFrom/expiresOn/complianceMapping.
Registry rules enforced: unique IDs; mandatory rules need >=1 reference; every reference.sourceId must exist in registries/sources/*.yaml;
dependsOn/conflictsWith/supersedes must resolve; any autofix other than none needs preserveBusinessLogic true;
autofix with fixRisk high/critical needs requiresApproval true. Authentication, payments, schema, API contract and
security-boundary rules must use autofix none and requiresApproval true.
Every rule must be unique and specific: its own intent, checks, acceptance criteria and exceptions. No copy-pasted text across rules.
Optional best practices must be `recommendation`/`optional`, never `mandatory`. Severity must be realistic.

## Source registry (registries/sources/<your-area>.yaml, YAML list)
Fields: id, title, provider, url, category, optional verifiedOn (YYYY-MM-DD, ONLY if you actually fetched/read the page this session).
Do not invent URLs or section identifiers. A `section` in a rule reference must be one you actually read; otherwise omit it.

## Skill (skills/<kebab-name>/SKILL.md)
Agent Skills spec: frontmatter name (= directory, lowercase, hyphens), description (<=1024 chars, what + when), optional
compatibility (<=500), metadata (string values only) with `version: "0.1.0"` and `rules: "ID1 ID2 ..."` (>=3 existing rule IDs).
Body (<500 lines) must have headings: Purpose, Scope, Applicability, Audit workflow, Evidence requirements, False positives,
Remediation constraints, Acceptance criteria, Output format. Skills reference rule IDs; they must not restate rule text.
Look at skills/ux-keyboard-experience/SKILL.md for the shape. Each skill covers one focused area (6-15 rules).

## Conventions
English only. Do not run git. Do not edit files outside your assigned prefixes/directories. Validate with
`node apps/cli/dist/src/main.js rules validate` and `... skills validate` (do NOT run npm build/test; if the dist is
mid-rebuild by another process, wait a few seconds and retry). Never claim a validator exists. Never fabricate policy references.
