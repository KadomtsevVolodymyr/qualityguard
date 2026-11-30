#!/usr/bin/env bash
set -euo pipefail
FRAMEWORK="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ensure_built() {
  if [ ! -d "$FRAMEWORK/node_modules" ]; then
    (cd "$FRAMEWORK" && npm ci --no-audit --no-fund >/dev/null)
  fi
  (cd "$FRAMEWORK" && npm run build >/dev/null)
}
if [ "${1:-}" = "--global" ]; then
  ACTION="${2:-install}"
  case "$ACTION" in
    install|update) ensure_built ;;
    status|uninstall) ;;
    *) echo "usage: scripts/setup.sh --global [install|update|status|uninstall]" >&2; exit 2 ;;
  esac
  if [ ! -f "$FRAMEWORK/apps/cli/dist/src/main.js" ]; then
    echo "QualityGuard CLI is not built at $FRAMEWORK; run: bash $FRAMEWORK/scripts/setup.sh --global" >&2
    exit 3
  fi
  node "$FRAMEWORK/apps/cli/dist/src/main.js" global "$ACTION"
  if [ "$ACTION" = "install" ] || [ "$ACTION" = "update" ]; then
    echo "Ready. In any project ask your agent: \"Run a full QualityGuard audit.\""
  fi
  exit 0
fi
TARGET="${1:-}"
if [ -z "$TARGET" ] || [ ! -d "$TARGET" ]; then
  echo "usage: scripts/setup.sh --global [install|update|status|uninstall]   (every project, recommended)" >&2
  echo "       scripts/setup.sh <project-dir> [agent ...]   (agents: claude-code codex cursor github-copilot generic)" >&2
  exit 2
fi
TARGET="$(cd "$TARGET" && pwd)"
shift
[ -f "$FRAMEWORK/apps/cli/dist/src/main.js" ] || ensure_built
AGENTS=("$@")
if [ ${#AGENTS[@]} -eq 0 ]; then
  [ -d "$TARGET/.claude" ] || [ -f "$TARGET/CLAUDE.md" ] && AGENTS+=(claude-code)
  [ -d "$TARGET/.cursor" ] && AGENTS+=(cursor)
  [ -d "$TARGET/.github" ] && [ -f "$TARGET/.github/copilot-instructions.md" ] && AGENTS+=(github-copilot)
  [ -f "$TARGET/AGENTS.md" ] || [ -d "$TARGET/.agents" ] && AGENTS+=(codex)
  [ ${#AGENTS[@]} -eq 0 ] && AGENTS=(claude-code)
fi
for agent in $(printf '%s\n' "${AGENTS[@]}" | awk '!seen[$0]++'); do
  node "$FRAMEWORK/apps/cli/dist/src/main.js" integrate "$agent" --target "$TARGET"
done
echo "Ready. Ask your agent: \"Run a full QualityGuard audit.\""
