#!/usr/bin/env bash
set -euo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir "$WORK/qualityguard"
(cd "$SRC" && tar --exclude=node_modules --exclude=dist --exclude=.qualityguard --exclude='*.tsbuildinfo' --exclude=.git -cf - .) | (cd "$WORK/qualityguard" && tar -xf -)
cd "$WORK/qualityguard"
npm ci --no-audit --no-fund >/dev/null
npm run build >/dev/null
node apps/cli/dist/src/main.js rules validate
node apps/cli/dist/src/main.js skills validate
REPO="$WORK/target"
mkdir -p "$REPO/lib"
cp -R "$SRC/fixtures/apps/flutter-notes-flawed/." "$REPO/"
BEFORE="$(cd "$REPO" && find . -type f -exec shasum {} + | sort | shasum)"
node apps/cli/dist/src/main.js audit "$REPO" --reports-dir "$WORK/reports" --format json --out "$WORK/out" 2>/dev/null
test -f "$WORK/out/qualityguard-report.json"
AFTER="$(cd "$REPO" && find . -type f -exec shasum {} + | sort | shasum)"
test "$BEFORE" = "$AFTER" || { echo "audit modified the audited project" >&2; exit 1; }
for agent in claude-code codex cursor github-copilot; do
  node apps/cli/dist/src/main.js integrate "$agent" --target "$REPO" >/dev/null
  test -f "$REPO/.qualityguard/integrations/$agent.json"
  node apps/cli/dist/src/main.js integrate "$agent" --target "$REPO" --uninstall >/dev/null
done
AFTER2="$(cd "$REPO" && find . -type f -exec shasum {} + | sort | shasum)"
test "$BEFORE" = "$AFTER2" || { echo "integration uninstall did not restore the project" >&2; exit 1; }
SETUP="$WORK/setup-target"
mkdir -p "$SETUP"
echo "# notes" > "$SETUP/AGENTS.md"
"$WORK/qualityguard/scripts/setup.sh" "$SETUP" >/dev/null
"$WORK/qualityguard/scripts/setup.sh" "$SETUP" >/dev/null
test -x "$SETUP/.qualityguard/qg"
test "$(grep -c 'qualityguard:begin' "$SETUP/AGENTS.md")" = "1"
"$SETUP/.qualityguard/qg" version >/dev/null
echo "clean install verified"
