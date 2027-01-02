#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python scripts/test-snapshot-lineage.py
build() {
  python scripts/build-snapshots.py --as-of 2026-12-01
}
build
first=$(mktemp -d)
trap 'rm -f "$first"/*.json; rmdir "$first"' EXIT
cp .snapshots/*.json "$first/"
build
diff -qr "$first" .snapshots
node_modules/.bin/tsc --noEmit --strict --resolveJsonModule --skipLibCheck --moduleResolution bundler --module esnext scripts/check-dashboard.ts
