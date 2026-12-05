"""Select the stable release version for a verified push to the default branch."""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
METADATA = ROOT / "studio/release.json"


def version_parts(version):
    if not re.fullmatch(r"(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}", version):
        raise ValueError("Expected a stable three-part version")
    return tuple(map(int, version.split(".")))


def next_version(requested, last):
    desired = version_parts(requested)
    if not last or desired > version_parts(last):
        return requested
    major, minor, patch = version_parts(last)
    return f"{major}.{minor}.{patch + 1}"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def select_release(repo, requested, sha):
    request = Request(f"https://api.github.com/repos/{repo}/releases/latest", headers={
        "Accept": "application/vnd.github+json", "User-Agent": "BuatanMalaysia-AI-release",
        "Authorization": "Bearer " + os.environ["GH_TOKEN"],
    })
    try:
        with urlopen(request, timeout=20) as response:
            tag = json.load(response)["tag_name"]
    except HTTPError as error:
        if error.code == 404:
            return next_version(requested, None), True
        raise
    if not tag.startswith("v"):
        raise ValueError("The latest official release has an unexpected tag")
    latest = tag[1:]
    version_parts(latest)
    previous = git("rev-parse", "--verify", tag + "^{commit}")
    if previous == sha:
        return latest, False
    # A delayed rerun of an older commit must never replace a newer release.
    ancestor = subprocess.run(["git", "merge-base", "--is-ancestor", sha, previous], cwd=ROOT)
    if ancestor.returncode == 0:
        return latest, False
    if ancestor.returncode != 1:
        raise RuntimeError("Could not compare release history")
    subprocess.run(["git", "merge-base", "--is-ancestor", previous, sha], cwd=ROOT, check=True)
    return next_version(requested, latest), True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--default-branch-push", action="store_true")
    args = parser.parse_args()
    metadata = json.loads(METADATA.read_text())
    version = metadata["version"]
    version_parts(version)
    publish = False
    if args.default_branch_push:
        if os.environ["GITHUB_REPOSITORY"] != metadata["repository"]:
            raise ValueError("This release belongs to a different repository")
        version, publish = select_release(metadata["repository"], version, os.environ["GITHUB_SHA"])
        metadata["version"] = version
        METADATA.write_text(json.dumps(metadata, indent=2) + "\n")
    print(f"Studio version {version}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as output:
            output.write(f"version={version}\npublish={str(publish).lower()}\n")


if __name__ == "__main__":
    main()
