# OpenAI Codex CLI integration

Research read: 2026-11-30. Sources: https://learn.chatgpt.com/docs/agent-configuration/agents-md and https://learn.chatgpt.com/docs/build-skills (the `developers.openai.com/codex/...` URLs redirect here).

## Verified

- AGENTS.md global: `~/.codex/AGENTS.override.md` if non-empty, else `~/.codex/AGENTS.md` (`CODEX_HOME` changes the base).
- AGENTS.md project: from the project root (Git root) down to the current directory, at most one file per directory, checked in order `AGENTS.override.md`, `AGENTS.md`, then names in `project_doc_fallback_filenames` (`~/.codex/config.toml`). Files are concatenated root-first, so closer files override.
- Size cap: `project_doc_max_bytes`, default 32 KiB. Instructions are built once per run or TUI session, so restart Codex after edits.
- Skills: repo `.agents/skills` (scanned from the current directory up to the repo root), user `$HOME/.agents/skills`, admin `/etc/codex/skills`, system skills bundled by OpenAI. Each skill is a directory with `SKILL.md` containing `name` and `description`. Invoke with `/skills` or `$`; also chosen implicitly from `description`.

## Install

1. Instructions: `integrate` copies `AGENTS-snippet.md` into the target repo. Append it to the project `AGENTS.md` (create the file if missing). Restart Codex.
2. Skills: `qualityguard skills install --target <repo>/.agents/skills`. The target path is verified by the Codex docs; the CLI invocation is the existing generic command, not tested against Codex.

## UNVERIFIED

- Whether `project_doc_fallback_filenames` is required for the snippet to load (not needed when the file is named `AGENTS.md`).
- That `qualityguard integrate` exists yet: no `integrate` command was found in `apps/cli/src` at research time.
