# Claude Code integration

Research read: 2026-11-30. Sources: https://code.claude.com/docs/en/skills, https://code.claude.com/docs/en/memory, https://code.claude.com/docs/en/slash-commands (the `docs.claude.com` URLs redirect here).

## Verified

- Skills: a skill is a directory containing `SKILL.md`. Project location `.claude/skills/<skill-name>/SKILL.md` (commit to share); personal location `~/.claude/skills/<skill-name>/SKILL.md`. Frontmatter fields are all optional; `description` is recommended and drives automatic loading. Unknown fields are ignored silently.
- CLAUDE.md: loaded at launch from `./CLAUDE.md` or `./.claude/CLAUDE.md` (project) and `~/.claude/CLAUDE.md` (user). Supports `@path/to/import` imports. Treated as context, not enforced configuration.
- AGENTS.md: Claude Code reads a repository's `AGENTS.md` when there is no `CLAUDE.md` in the working directory or above it.
- Slash commands: `.claude/commands/*.md` still works (legacy); the docs now recommend skills for new work.

## Install

1. Skills (verified location, qualityguard CLI behaviour as documented in the repo):
   `qualityguard skills install --target <repo>/.claude/skills`
   Use `--target ~/.claude/skills` for user level.
2. Instructions: `integrate claude-code --target <repo>` writes a managed block into `CLAUDE.md` and the `.qualityguard/qg` shim.

## UNVERIFIED

- `~/.claude/commands/` as a personal command location (the fetched docs did not confirm it).
- That `qualityguard integrate` exists yet: no `integrate` command was found in `apps/cli/src` at research time. Only the `plan`, `audit` and `skills` commands were found.
