#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# The hosting image provides Python and pip. Developers can use an existing uv.
if ! command -v uv >/dev/null; then
  tools=$(mktemp -d)
  python3 -m pip install --target "$tools" --disable-pip-version-check uv==0.14.0
  export PATH="$tools/bin:$PATH"
fi
uv run --no-project --python "$(cat .python-version)" --with-requirements requirements.txt python scripts/build-snapshots.py
