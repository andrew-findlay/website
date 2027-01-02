"""Build the candidate data outside Vite's public tree, using only versioned inputs."""
import argparse
import datetime
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

import duckdb

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "dbt_project"


def build(project, as_of):
    for directory in ("models", "seeds", "tests"):
        shutil.copytree(PROJECT / directory, project / directory)
    for filename in ("dbt_project.yml", "profiles.yml"):
        shutil.copyfile(PROJECT / filename, project / filename)
    # Sources point at main_raw by name. Seed before resolving the model graph.
    for command in ("seed", "run", "test"):
        subprocess.run(
            ["dbt", command, "--profiles-dir", ".", "--vars", json.dumps({"as_of": as_of})],
            cwd=project, check=True,
            env={**os.environ, "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"},
        )


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + "\n")


def cv_parents(manifest, approved):
    cv_id = "model.careeros.mart__cv"
    nodes = manifest["nodes"]
    sources = manifest["sources"]
    if cv_id not in nodes:
        raise ValueError("Missing mart__cv in the dbt manifest")

    database = nodes[cv_id]["database"]
    parents = set()
    for parent_id in manifest["parent_map"][cv_id]:
        if parent_id.startswith("model.") and parent_id in nodes:
            parent = nodes[parent_id]
            identifier = parent["alias"]
        elif parent_id.startswith("source.") and parent_id in sources:
            parent = sources[parent_id]
            identifier = parent["identifier"]
        else:
            raise ValueError("Unresolved direct parent of mart__cv")
        qualified = f"{parent['schema']}.{identifier}"
        if parent["database"] != database or qualified not in approved:
            raise ValueError("Unapproved direct parent of mart__cv")
        parents.add(identifier)
    return sorted(parents)


def export(db, out, manifest):
    # Match full types, including nested STRUCT fields. Fail closed on schema drift.
    approved = json.loads((ROOT / "scripts/public-schema.json").read_text())
    relations = db.sql("select table_schema, table_name from information_schema.tables").fetchall()
    if {f"{schema}.{name}" for schema, name in relations} != set(approved):
        raise ValueError("Review changed relations in scripts/public-schema.json")
    parents = cv_parents(manifest, approved)
    index = []
    for qualified, fields in approved.items():
        schema, name = qualified.split(".")
        layer = schema.removeprefix("main_")
        relation = db.table(qualified)
        if dict(zip(relation.columns, map(str, relation.types))) != fields:
            raise ValueError(f"Review public columns and nested fields for {name}")
        if layer == "raw":
            columns = ",\n".join(f"  {key} {kind}" for key, kind in fields.items())
            code = f"CREATE TABLE {name} (\n{columns}\n);"
        else:
            code = (PROJECT / "models" / layer / f"{name}.sql").read_text().strip()
        order = "id" if layer == "raw" else "ALL"
        records = db.sql(f"select to_json(t) from (select * from {qualified} order by {order} limit 20) t")
        rows = [json.loads(record) for record, in records.fetchall()]
        item = {"name": name, "layer": layer}
        write_json(out / f"{name}.json", {"code": code, "columns": fields, "rows": rows})
        if name == "mart__cv":
            item["parents"] = parents
            if len(rows) != 1:
                raise ValueError("Expected exactly one public CV")
            write_json(out / "dashboard.json", rows[0]["cv"])
        index.append(item)
    write_json(out / "index.json", index)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--as-of", type=datetime.date.fromisoformat, default=datetime.date.today())
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        project = Path(tmp)
        build(project, args.as_of.isoformat())
        out = project / "snapshots"
        out.mkdir()
        manifest = json.loads((project / "target/manifest.json").read_text())
        with duckdb.connect(str(project / "careeros.duckdb"), read_only=True) as db:
            export(db, out, manifest)
        target = ROOT / ".snapshots"
        target.mkdir(exist_ok=True)
        for stale in target.glob("*.json"):
            if not (out / stale.name).exists():
                stale.unlink()
        shutil.copytree(out, target, dirs_exist_ok=True)


if __name__ == "__main__":
    main()
