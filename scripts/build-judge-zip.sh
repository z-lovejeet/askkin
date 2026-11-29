#!/bin/bash
# Builds the Kin Guard extension with the JUDGING App Check debug token (from the gitignored .env.judge)
# and zips it OUTSIDE the repo. Share the zip only via the Devpost testing instructions; revoke the
# token in Firebase console after judging (Dec 16). Your personal dev token is never included.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.judge ] || { echo "missing .env.judge"; exit 1; }
OUT="${1:-../askkin-kin-guard-v1.0.zip}"
cp .env .env.dev.bak
cp .env.judge .env
trap 'mv .env.dev.bak .env' EXIT
pnpm --filter @askkin/extension build >/dev/null
JUDGE=$(grep '^VITE_APPCHECK_DEBUG_TOKEN=' .env.judge | cut -d= -f2)
DEV=$(grep '^VITE_APPCHECK_DEBUG_TOKEN=' .env.dev.bak | cut -d= -f2)
grep -rq "$JUDGE" apps/extension/dist || { echo "judge token missing from build"; exit 1; }
if grep -rq "$DEV" apps/extension/dist; then echo "dev token leaked into judge build"; exit 1; fi
rm -f "$OUT"; (cd apps/extension/dist && zip -qr "$OLDPWD/$OUT" .)
echo "wrote $OUT ($(du -h "$OUT" | cut -f1))"
