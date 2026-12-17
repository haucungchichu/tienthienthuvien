#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/source" output
# Preview the current main source without modifying it or deploying anything.
git fetch --no-tags origin refs/heads/main
SOURCE_COMMIT="$(git rev-parse FETCH_HEAD)"
git archive FETCH_HEAD | tar -x -C "$TMP/source"
cd "$TMP/source"
printf '%s\n' "$SOURCE_COMMIT" > "$ROOT/output/source-commit.txt"
mkdir -p _site/reader
# Release metadata read-only; any history changes remain in this temporary checkout.
python3 sync-release.py _site/release.json release-history.json
cp index.html changelog.json release-history.json _site/
for f in reader/reader.js reader/import.js reader/local.js reader/sw.js reader/pwa.js reader/sources.js reader/export.js reader/source-ui.js reader/damdao.js reader/capacity.js; do
  node --check "$f"
done
node tools/test-site-capacity.cjs
node reader/test-reader.cjs
cp reader/index.html reader/reader.js reader/import.js reader/config.json reader/manifest.webmanifest reader/local.js reader/sw.js reader/pwa.js reader/icon.svg reader/sources.js reader/export.js reader/source-ui.js reader/damdao.js reader/capacity.js _site/reader/
python3 - <<'PY'
import os,json,re
from pathlib import Path
raw=os.environ.get('DAMDAO_CATALOG_PUBLIC_JWK','').strip()
if raw:
    k=json.loads(raw)
    assert k.get('kty')=='EC' and k.get('crv')=='P-256' and 'd' not in k
    assert all(re.fullmatch(r'[A-Za-z0-9_-]{43}',k.get(n,'')) for n in ('x','y'))
    p=Path('_site/reader/config.json')
    c=json.loads(p.read_text())
    c['damdaoPublicJwk']={n:k[n] for n in ('kty','crv','x','y')}
    p.write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n')
PY
SITE_COMMIT="$SOURCE_COMMIT" node tools/site-capacity.cjs _site
tar -C _site -czf "$ROOT/output/Tien-Thien-Thu-Vien-Web-preview.tar.gz" .
