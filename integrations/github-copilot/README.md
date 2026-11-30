# GitHub Copilot integration

Research read: 2026-11-30. Sources: https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions and https://docs.github.com/en/copilot/concepts/agents/about-agent-skills.

## Verified

- Repository-wide instructions: `.github/copilot-instructions.md`.
- Path-specific instructions: `.github/instructions/<NAME>.instructions.md` (subdirectories allowed), frontmatter key `applyTo` with comma-separated globs. Optional `excludeAgent`: `"code-review"` or `"cloud-agent"`. On GitHub.com, path-specific instructions currently work only for cloud agent and code review.
- Agent instructions: `AGENTS.md` anywhere in the repo (nearest one wins for a directory); a single `CLAUDE.md` or `GEMINI.md` in the root is also accepted.
- Repo-wide and matching path-specific files are both used. Code review reads instructions from the PR head branch.
- Agent Skills: project `.github/skills`, `.claude/skills` or `.agents/skills`; personal `~/.copilot/skills` or `~/.agents/skills`. Supported in Copilot CLI, cloud agent, code review, and agent mode in VS Code, Visual Studio and JetBrains (version-dependent).

## Install

1. Instructions: `integrate` copies `qualityguard.instructions.md` into `.github/instructions/`. `applyTo: "**"` applies it to all files.
2. Skills: `qualityguard skills install --target <repo>/.github/skills` (or `.agents/skills`).

## Skill format

Checked 2026-11-30 against https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills: project skills live in `.github/skills/<name>/SKILL.md` with required `name` and `description` frontmatter. `integrate github-copilot` installs into `.github/skills/`.

## UNVERIFIED

- Loading inside a real Copilot installation: not exercised.
- Whether `applyTo` path-specific files are applied in chat on GitHub.com (the docs say only cloud agent and code review there). Treat chat behaviour as unverified.
