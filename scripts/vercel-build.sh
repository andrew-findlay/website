#!/usr/bin/env bash
set -euo pipefail

# Trial the generator only on the snapshot PR. Vite still serves the existing UI.
if [[ "${VERCEL_ENV:-}" == preview && "${VERCEL_GIT_COMMIT_REF:-}" == feat/dbt-snapshot-build ]]; then
  tools=$(mktemp -d)
  python3 -m pip install --target "$tools" --disable-pip-version-check uv==0.14.0
  "$tools/bin/uv" run --no-project --python "$(cat .python-version)" \
    --with-requirements requirements.txt python scripts/build-snapshots.py
  test -s .snapshots/dashboard.json
fi

npm run build
