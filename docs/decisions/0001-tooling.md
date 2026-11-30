# ADR 0001: Tooling and layout

- npm workspaces instead of pnpm: pnpm is not installed on the primary dev machine and npm workspaces cover the need.
- Skills live flat in `skills/<name>/` because the Agent Skills spec (agentskills.io/specification, verified 2026-11-30) requires the skill name to equal its directory name. Category is expressed through rule categories and metadata.
- Rules are one YAML file per atomic rule, validated by zod; skills reference rule IDs via `metadata.rules`.
- Runtime dependencies are limited to `yaml` and `zod`.
