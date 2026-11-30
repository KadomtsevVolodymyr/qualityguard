# Cursor integration

Research read: 2026-11-30. Source: https://cursor.com/docs/context/rules.

## Verified

- Project rules: `.cursor/rules/*.mdc`, version-controlled. A plain `.md` file in `.cursor/rules` is ignored.
- Frontmatter fields: `description` (agent can pull the rule in by relevance), `globs` (comma-separated patterns that auto-attach the rule), `alwaysApply` (`true` applies to every chat, ignoring `globs` and `description`).
- Rule types derived from these fields: Always Apply (`alwaysApply: true`), Apply to Specific Files (`globs`), Apply Intelligently (`description` only), Apply Manually (none set, @-mention only).
- AGENTS.md: plain Markdown, supported in the project root and subdirectories; nested files combine with parents, and the more specific one wins.
- Precedence: Team Rules, then Project Rules, then User Rules.

## Install

1. `integrate` copies `qualityguard.mdc` into `<repo>/.cursor/rules/`. The template uses `alwaysApply: false` with a `description`, so the agent loads it when an audit is requested.
2. Alternatively, use AGENTS.md (see the Codex integration) for a plain-Markdown copy.

## Skills

Checked 2026-11-30 against https://cursor.com/docs/skills: Cursor discovers `SKILL.md` folders in `.cursor/skills/` and `.agents/skills/`; `name` must match the folder and `description` is required. `integrate cursor` installs into `.cursor/skills/`.

## UNVERIFIED

- The legacy `.cursorrules` file status. Not stated in the fetched page.
- Loading inside a real Cursor installation: not exercised.
