"""Confirm the production dbt relationship test rejects an orphan in an isolated copy."""
import csv
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    for folder in ("seeds", "models", "tests"):
        shutil.copytree(Path("dbt_project") / folder, root / folder)
    for file in ("profiles.yml", "dbt_project.yml"):
        shutil.copyfile(Path("dbt_project") / file, root / file)
    fixture = root / "seeds/role_skill.csv"
    with fixture.open(newline="") as source:
        rows = list(csv.reader(source))
    rows[1][rows[0].index("role_id")] = "-999999"
    with fixture.open("w", newline="") as output:
        csv.writer(output).writerows(rows)

    def dbt(command, *args):
        return subprocess.run(
            ["dbt", command, "--profiles-dir", ".", *args],
            env={**os.environ, "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"},
            cwd=root, check=command != "test",
        )

    dbt("seed")
    test = dbt("test", "--select", "seed_references_and_dates")
    results = json.loads((root / "target/run_results.json").read_text())["results"]
    if (test.returncode != 1 or len(results) != 1 or results[0]["status"] != "fail"
            or results[0]["failures"] != 1):
        raise RuntimeError("Expected exactly one rejected role reference")
    print("Verified that the test rejects the orphaned role reference")
