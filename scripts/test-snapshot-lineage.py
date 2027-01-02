"""Check that the public CV lineage includes only approved direct relations."""
from pathlib import Path
import runpy
import unittest

cv_parents = runpy.run_path(Path(__file__).with_name("build-snapshots.py"))["cv_parents"]


class CvParentsTest(unittest.TestCase):
    def setUp(self):
        self.cv = "model.careeros.mart__cv"
        self.model = "model.careeros.profile"
        self.source = "source.careeros.raw.credentials"
        self.manifest = {
            "nodes": {
                self.cv: {"database": "careeros", "schema": "main_mart", "alias": "mart__cv"},
                self.model: {"database": "careeros", "schema": "main_mart", "alias": "mart__profile"},
            },
            "sources": {
                self.source: {"database": "careeros", "schema": "main_raw", "identifier": "certification"},
            },
            "parent_map": {
                self.cv: [self.model, self.source],
                self.model: ["model.careeros.some_transitive_parent"],
            },
        }
        self.approved = {"main_mart.mart__profile", "main_raw.certification"}

    def test_resolves_model_aliases_and_source_identifiers_in_sorted_order(self):
        expected = ["certification", "mart__profile"]
        self.assertEqual(cv_parents(self.manifest, self.approved), expected)
        self.manifest["parent_map"][self.cv].reverse()
        self.assertEqual(cv_parents(self.manifest, self.approved), expected)

    def test_rejects_unknown_parent(self):
        self.manifest["parent_map"][self.cv].append("model.careeros.unknown")
        with self.assertRaisesRegex(ValueError, "Unresolved direct parent"):
            cv_parents(self.manifest, self.approved)

    def test_rejects_parent_in_unapproved_schema(self):
        self.manifest["sources"][self.source]["schema"] = "private"
        with self.assertRaisesRegex(ValueError, "Unapproved direct parent"):
            cv_parents(self.manifest, self.approved)

    def test_rejects_same_schema_and_identifier_in_another_database(self):
        self.manifest["sources"][self.source]["database"] = "external"
        with self.assertRaisesRegex(ValueError, "Unapproved direct parent"):
            cv_parents(self.manifest, self.approved)


if __name__ == "__main__":
    unittest.main()
