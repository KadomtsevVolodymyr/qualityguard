#!/usr/bin/env bash
set -euo pipefail
FW="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-/tmp/qg-eval/out}"
BLIND="${2:-/tmp/qg-eval}"
for run in flutter-notes-flawed flutter-notes-clean react-shop-flawed react-shop-clean express-orders-flawed express-orders-clean store-release-flawed store-release-clean; do
  app="${run%-*}"; variant="${run##*-}"
  rep="$(mktemp -d)"
  node "$FW/apps/cli/dist/src/main.js" audit "$BLIND/$run" --reports-dir "$rep" --agent-findings "$OUT/$run.json" --format json --out "$rep/o" >/dev/null 2>"$rep/err" || true
  node "$FW/apps/cli/dist/src/main.js" eval score "$FW/fixtures/apps/$app-$variant/expected.json" "$rep/o/qualityguard-report.json" > "$OUT/$run.pipeline-score.json"
  node -e "const d=require('$OUT/$run.pipeline-score.json');console.log('$run',JSON.stringify({seeded:d.seeded,reported:d.reported,tp:d.truePositives,fp:d.falsePositives,fn:d.falseNegatives,precision:d.precision,recall:d.recall}))"
done
