from io import BytesIO
import importlib.util
from pathlib import Path
import sqlite3
import tempfile
import unittest
from zipfile import ZipFile


def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


release = load("public-release")
versions = load("release-version")


class PublicReleaseTest(unittest.TestCase):
    def test_release_versions(self):
        self.assertEqual(versions.next_version("0.1.0", None), "0.1.0")
        self.assertEqual(versions.next_version("0.1.0", "0.1.9"), "0.1.10")
        self.assertEqual(versions.next_version("1.0.0", "0.2.1"), "1.0.0")

    def test_nested_credentials_are_rejected_without_printing_values(self):
        token = b"sk-" + b"x" * 36
        stream = BytesIO()
        with ZipFile(stream, "w") as package:
            package.writestr("source/example.js", b"const example = '" + token + b"';")
        with self.assertRaises(release.ReleaseError) as caught:
            release.Audit().inspect("template.zip", stream.getvalue())
        self.assertIn("source/example.js", str(caught.exception))
        self.assertNotIn(token.decode(), str(caught.exception))

    def test_private_studio_files_and_populated_env(self):
        audit = release.Audit()
        for name in ("studio/data/backup.json", ".env.local", "project/operator.key"):
            with self.subTest(name=name), self.assertRaises(release.ReleaseError):
                audit.inspect(name, b"")
        with self.assertRaises(release.ReleaseError):
            audit.inspect(".env.example", b"CHIP_SECRET_KEY=example-value")

    def test_fresh_seed_allows_only_synthetic_accounts(self):
        with ZipFile(release.ROOT / "templates/Ruang-Reka.zip") as template:
            starter = template.read("database/starter.sqlite")
        release.check_seed(starter, "clean starter")
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "test.sqlite"
            path.write_bytes(starter)
            db = sqlite3.connect(path)
            try:
                db.execute("INSERT INTO sessions(hash,user,expires) VALUES('fixture','host',1)")
                db.commit()
            finally:
                db.close()
            with self.assertRaises(release.ReleaseError):
                release.check_seed(path.read_bytes(), "used starter")


if __name__ == "__main__":
    unittest.main()
