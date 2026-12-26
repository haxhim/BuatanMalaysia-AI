"""Check the public file manifest and optionally assemble a clean GitHub source ZIP."""

import argparse
from hashlib import sha256
from io import BytesIO
import os
from pathlib import Path, PurePosixPath
import re
import sqlite3
import stat
import subprocess
import sys
import tempfile
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = "scripts/public-files.txt"
APP = "BuatanMalaysia-AI"
AUTOMATION_KIT = {"runner.mjs", "Dockerfile", "LICENSE", "compose.yaml", "compose.live.yaml",
                  "compose.ai.yaml", "Caddyfile", ".dockerignore", "README.md", "deploy.yml"}
PRIVATE_DIRS = {".git", ".ssh", ".aws", ".openai", ".wrangler", ".codex", ".agents",
                ".app-state", ".sites-runtime", "node_modules", "test-results", "__macosx"}
PRIVATE_SUFFIXES = (".pem", ".key", ".p12", ".pfx", ".db", ".sqlite-wal", ".sqlite-shm", ".log", ".bak")
SENSITIVE_NAME = re.compile(r"(?:^|_)(?:API_KEY|SECRET(?:_KEY)?|PRIVATE_KEY|TOKEN|PASSWORD|ENCRYPTION_KEY)$", re.I)
SEED = re.compile(r"(?:^|/)(?:database/starter|starters/(?:blank|membership|corporate|sales|shop|system)-(?:en|ms))\.sqlite$")
RUNTIME = "Buma-Studio.runtime"
STUDIO_TOP = {"scripts", "local-dist", "drizzle", "LICENSE", "release.json", "package.json"}
TEMPLATE_TOP = {"_host", "source", "database", "drizzle", "starters", "app.json", ".env.example",
                "compose.yaml", "Dockerfile", ".dockerignore", "package.json", "AGENTS.md", "README.md"}
TOKEN_PATTERNS = [
    rb"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----\s+[A-Za-z0-9+/=]{30}",
    rb"\bsk-(?:ant-|or-v1-|proj-|svcacct-)?[A-Za-z0-9_-]{28,}",
    rb"\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{35,})",
    rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    rb"\b(?:AIza[0-9A-Za-z_-]{35}|gsk_[A-Za-z0-9]{35,}|xox[baprs]-[0-9A-Za-z-]{25,})",
    rb"\bappgprj_[0-9a-f]{32}\b",
]
TOKEN = re.compile(b"|".join(b"(?:" + pattern + b")" for pattern in TOKEN_PATTERNS))
MAX_FILE = 64 * 1024 * 1024


class ReleaseError(Exception):
    pass


def safe_name(name):
    parts = name.split("/")
    if (not name or any(p in ("", ".", "..") for p in parts)
            or re.search(r"[\\:\x00-\x1f]", name)):
        raise ReleaseError("Invalid relative release path")
    lower = name.lower()
    base = parts[-1].lower()
    if (set(lower.split("/")) & PRIVATE_DIRS or lower.startswith("studio/data/")
            or base.startswith((".env", ".dev.vars")) and base != ".env.example"
            or base in {"credentials.json", "id_rsa", "id_ed25519", "studio.sqlite", ".netrc", ".ds_store"}
            or base.endswith(PRIVATE_SUFFIXES)):
        raise ReleaseError(f"Local-only file in distribution: {name}")


def local_markers():
    # Compare locally configured credentials in memory. Only file names appear in reports.
    values = {v for k, v in os.environ.items() if SENSITIVE_NAME.search(k) and len(v) >= 12}
    home = str(Path.home())
    if len(home) > 6:
        values.add(home)
    for filename in [".env", "studio/.env"]:
        config = ROOT / filename
        if config.is_file():
            for line in config.read_text().splitlines():
                key, sep, value = line.strip().partition("=")
                value = value.strip().strip("\"'")
                if sep and SENSITIVE_NAME.search(key) and len(value) >= 12:
                    values.add(value)
    return [v.encode() for v in values]


def check_seed(data, location):
    # Starter databases have one synthetic host and no activity, connections or other accounts.
    with tempfile.TemporaryDirectory() as tmp:
        seed = Path(tmp) / "starter.sqlite"
        seed.write_bytes(data)
        db = sqlite3.connect(seed.as_uri() + "?mode=ro&immutable=1", uri=True)
        try:
            db.execute("PRAGMA trusted_schema=OFF")
            for (table,) in db.execute("SELECT name FROM sqlite_master WHERE type='table'"):
                if not re.fullmatch(r"[a-z_][a-z0-9_]*", table):
                    raise ReleaseError(f"Unexpected seed table in {location}")
                if table in {"_migrations", "institutions", "users", "projects", "deployments"}:
                    continue
                if db.execute(f'SELECT 1 FROM "{table}" LIMIT 1').fetchone():
                    raise ReleaseError(f"Stored activity in {location} ({table})")
            expected = [
                ("SELECT id,name,provider,secret,models FROM institutions",
                 [("personal", "Independent workspace", "https://api.openai.com/v1", None, "[]")]),
                ("SELECT id,name,email,password,recovery,external,preferred_connection FROM users",
                 [("host", "App host", None, None, None, None, None)]),
                ("SELECT id,owner FROM projects", [("application", "host")]),
                ("SELECT id,project FROM deployments", [("app", "application")]),
            ]
            if any(db.execute(sql).fetchall() != rows for sql, rows in expected):
                raise ReleaseError(f"Unexpected account, project or credential in {location}")
        finally:
            db.close()


class Audit:
    def __init__(self):
        self.markers = local_markers()
        self.checked = set()
        self.seeds = 0
        self.archives = 0
        self.expanded = 0

    def inspect(self, name, data, parent=""):
        safe_name(name)
        location = parent + name
        if name == RUNTIME or name.endswith(".zip"):
            if parent.count("!") > 3:
                raise ReleaseError(f"Excessive archive nesting at {location}")
            digest = sha256(data).digest()
            if digest in self.checked:
                return
            with ZipFile(BytesIO(data)) as archive:
                names = set()
                for item in archive.infolist():
                    entry = item.filename.rstrip("/")
                    safe_name(entry)
                    parts = entry.split("/")
                    if name == RUNTIME:
                        if parts[0] != APP or len(parts) > 1 and parts[1] not in STUDIO_TOP:
                            raise ReleaseError(f"Unlisted Studio package path in {location}: {entry}")
                    elif name in ("studio/public/automation/docker.zip", APP + "/local-dist/automation/docker.zip"):
                        if entry not in AUTOMATION_KIT:
                            raise ReleaseError(f"Unlisted automation package path in {location}: {entry}")
                    elif parts[0] not in TEMPLATE_TOP:
                        raise ReleaseError(f"Unlisted template package path in {location}: {entry}")
                    if entry.casefold() in names or stat.S_ISLNK(item.external_attr >> 16):
                        raise ReleaseError(f"Duplicate path or symbolic link in {location}")
                    names.add(entry.casefold())
                    self.expanded += item.file_size
                    if item.file_size > MAX_FILE or self.expanded > 512 * 1024 * 1024:
                        raise ReleaseError(f"Release size limit at {location}")
                    if not item.is_dir():
                        self.inspect(entry, archive.read(item), location + "!")
            self.checked.add(digest)
            self.archives += 1
            return
        if TOKEN.search(data) or any(marker in data for marker in self.markers):
            raise ReleaseError(f"Possible private credential or local identity in {location}")
        if PurePosixPath(name).name == ".env.example":
            for line in data.decode().splitlines():
                key, sep, value = line.strip().partition("=")
                if sep and not key.startswith("#") and SENSITIVE_NAME.search(key) and value.strip("\"' "):
                    raise ReleaseError(f"Populated credential field in {location}")
        if name.endswith(".sqlite") or data.startswith(b"SQLite format 3\x00"):
            if not parent or not SEED.search(name):
                raise ReleaseError(f"Unexpected database in {location}")
            digest = sha256(data).digest()
            if digest not in self.checked:
                check_seed(data, location)
                self.checked.add(digest)
                self.seeds += 1


def public_paths():
    paths = (ROOT / MANIFEST).read_text().splitlines()
    if len(paths) != len(set(p.casefold() for p in paths)) or MANIFEST not in paths:
        raise ReleaseError("Public manifest is incomplete or has conflicting paths")
    if (ROOT / ".git").exists():
        tracked = subprocess.check_output(["git", "-C", str(ROOT), "ls-files", "-z"]).decode().split("\0")
        extra = set(filter(None, tracked)) - set(paths)
        if extra:
            raise ReleaseError("Tracked file outside public manifest: " + sorted(extra)[0])
    for name in paths:
        safe_name(name)
        path = ROOT / name
        if not path.is_file() or path.resolve() != path or path.stat().st_size > MAX_FILE:
            raise ReleaseError(f"Missing, oversized or linked public file: {name}")
    return paths


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Write an audited, GitHub-ready source ZIP")
    parser.add_argument("--before-build", action="store_true", help="Audit inputs before CI rebuilds the desktop runtime")
    args = parser.parse_args()
    if args.before_build and args.output:
        raise ReleaseError("Build the current desktop runtime before packaging a release")
    paths = public_paths()
    runtime = ROOT / "studio/desktop" / RUNTIME
    if not args.before_build:
        with ZipFile(runtime) as package:
            if package.read(f"{APP}/release.json").replace(b"\r\n", b"\n") != (ROOT / "studio/release.json").read_bytes().replace(b"\r\n",b"\n"):
                raise ReleaseError("Rebuild the desktop runtime for this release")
            required = {"local-dist/index.html", "local-dist/app-kit.zip", "scripts/local-server.mjs",
                        "scripts/studio-launcher.mjs", "scripts/wasm/simd.wasm", "scripts/wasm/nosimd.wasm"}
            if not all(f"{APP}/{name}" in package.namelist() for name in required):
                raise ReleaseError("Incomplete desktop runtime")
    if args.output and (args.output.resolve() in {ROOT / p for p in paths} or args.output.suffix.lower() != ".zip"):
        raise ReleaseError("Choose an output ZIP outside the public file manifest")
    audit = Audit()
    if not args.before_build:
        audit.inspect(RUNTIME, runtime.read_bytes())
    with tempfile.TemporaryDirectory(dir=args.output.resolve().parent if args.output else None) as tmp:
        stage = Path(tmp) / "public.zip"
        archive = ZipFile(stage, "w", ZIP_DEFLATED, compresslevel=6) if args.output else None
        try:
            for name in paths:
                data = (ROOT / name).read_bytes()
                audit.inspect(name, data)
                if archive:
                    item = ZipInfo(f"{APP}/{name}", (2026, 1, 1, 0, 0, 0))
                    item.create_system = 3
                    item.external_attr = (0o100755 if name.endswith(".sh") else 0o100644) << 16
                    archive.writestr(item, data, compress_type=ZIP_DEFLATED)
        finally:
            if archive:
                archive.close()
        if args.output:
            os.replace(stage, args.output)
    print(f"Verified {len(paths)} public files, {audit.archives} distinct archives and {audit.seeds} clean seed databases.")
    if args.output:
        print(f"{sha256(args.output.read_bytes()).hexdigest()}  {args.output.name}")


if __name__ == "__main__":
    try:
        main()
    except (ReleaseError, OSError, sqlite3.Error, BadZipFile, UnicodeError) as exc:
        sys.exit(f"Public release check failed: {exc}")
