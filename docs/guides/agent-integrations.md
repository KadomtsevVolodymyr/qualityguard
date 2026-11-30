# Agent integrations

Research read: 2026-11-30. Templates live in `integrations/<agent>/`. Each agent README lists its own sources and unverified items.

| Agent | Instructions file | Skills location | Status |
| :- | :- | :- | :- |
| Claude Code | `CLAUDE.md` (`./CLAUDE.md`, `./.claude/CLAUDE.md`, `~/.claude/CLAUDE.md`); reads `AGENTS.md` when no CLAUDE.md is present | `.claude/skills/<name>/SKILL.md`, `~/.claude/skills/` | Verified (https://code.claude.com/docs/en/memory, https://code.claude.com/docs/en/skills) |
| OpenAI Codex CLI | `AGENTS.md` (+ `AGENTS.override.md`, `project_doc_fallback_filenames`) | `.agents/skills/<name>/SKILL.md`, `~/.agents/skills/` | Verified (https://learn.chatgpt.com/docs/agent-configuration/agents-md, https://learn.chatgpt.com/docs/build-skills) |
| Cursor | `.cursor/rules/*.mdc` (`description`, `globs`, `alwaysApply`); `AGENTS.md` | `.cursor/skills/`, `.agents/skills/` | Rules and skills format verified from documentation (https://cursor.com/docs/context/rules, https://cursor.com/docs/skills) |
| GitHub Copilot | `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` (`applyTo`), `AGENTS.md` | `.github/skills`, `.claude/skills`, `.agents/skills`; `<name>/SKILL.md` | Instructions and skill format verified from documentation, path-specific chat behaviour unverified (https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions, https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) |

## Unverified or missing in the CLI

- `qualityguard integrate <agent> --target <repo>` installs skills and the instruction template, `integrate status` and `update` keep them current, and `--uninstall` restores the repository (tested for all four agents against temporary repositories; exercised inside a real application only for Claude Code, which listed the skills and invoked `quality-audit` in a headless run on 2026-11-30).
- Claude Code personal `~/.claude/commands/` path: not confirmed.
- `.cursorrules` status: not checked.
- Copilot chat use of `applyTo` files on GitHub.com: not confirmed.

## Template placeholder

All templates use `{{SKILLS_DIR}}` for the skills location; `integrate` must substitute it with the absolute or repo-relative path where `qualityguard skills install` placed the skills.
