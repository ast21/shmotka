"""Build and validate releases from changes/<task>-<suffix>.md."""
import argparse
from dataclasses import dataclass
from datetime import date
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
from tempfile import TemporaryDirectory
import tomllib

BUMP = ("patch", "minor", "major")
CHANGELOG = "CHANGELOG.md"
RELEASE_COMMITS = ".github/release-commits.txt"
RELEASE_BRANCH = "release/next"
FRAGMENT_NAME = re.compile(r"changes/[1-9][0-9]*-[a-z0-9]+\.md")
VERSION = r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)"
ENTRY = re.compile(r"^## (" + VERSION + r") — ([0-9]{4}-[0-9]{2}-[0-9]{2}) — (\S.*)$")
JSON_VERSIONS = {
    "package.json": (("version",),),
    "package-lock.json": (("version",), ("packages", "", "version")),
    "npm-shrinkwrap.json": (("version",), ("packages", "", "version")),
    "composer.json": (("version",),),
}
TOML_VERSIONS = {
    "pyproject.toml": (("project", "version"), ("tool", "poetry", "version")),
    "Cargo.toml": (("package", "version"), ("workspace", "package", "version")),
}

MANIFESTS = JSON_VERSIONS.keys() | TOML_VERSIONS.keys()
DERIVED_LOCKFILES = {"Cargo.lock", "composer.lock", "pnpm-lock.yaml", "poetry.lock", "uv.lock", "yarn.lock"}


@dataclass(frozen=True)
class Fragment:
    path: str
    bump: str
    title: str
    tags: tuple[str, ...]
    items: tuple[str, ...]


def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd).decode("utf-8")


def changed_paths(base, head):
    return git("diff", "--name-only", "--no-renames", "-z", base, head).split("\0")[:-1]


def paths_at(revision, path):
    return git("ls-tree", "-r", "--name-only", "-z", revision, "--", path).split("\0")[:-1]


def read_at(revision, path):
    return git("show", f"{revision}:{path}") if paths_at(revision, path) == [path] else ""


def parse_fragment(path, text):
    if not FRAGMENT_NAME.fullmatch(path):
        raise ValueError(f"{path}: expected changes/<task>-<suffix>.md")
    front, separator, body = text.removeprefix("---\n").partition("\n---\n")
    if not text.startswith("---\n") or not separator:
        raise ValueError(f"{path}: expected front matter between --- lines")

    fields = {}
    for line in front.splitlines():
        key, colon, value = line.partition(":")
        if not colon or key not in {"bump", "title"} or key in fields:
            raise ValueError(f"{path}: expected one bump and one title")
        fields[key] = value.strip()
    bump = fields.get("bump")
    title = fields.get("title", "")
    if bump not in BUMP or not title or any(ord(char) < 32 for char in title):
        raise ValueError(f"{path}: expected bump: major|minor|patch and a single-line title")

    lines = [line.strip() for line in body.splitlines() if line.strip()]
    if not lines or not re.fullmatch(r"#[\w-]+(?: +#[\w-]+)*", lines[0]):
        raise ValueError(f"{path}: expected a line of hashtags above the bullet points")
    if len(lines) < 2 or any(not line.startswith("- ") for line in lines[1:]):
        raise ValueError(f"{path}: expected at least one '- ' bullet point")
    return Fragment(path, bump, title, tuple(lines[0].split()), tuple(lines[1:]))


def fragments_at(revision):
    return [
        parse_fragment(path, read_at(revision, path))
        for path in paths_at(revision, "changes/")
        if path.endswith(".md")
    ]


def top_entry(changelog):
    for line in changelog.splitlines():
        if line.startswith("## "):
            match = ENTRY.fullmatch(line)
            if not match:
                raise ValueError("Malformed top CHANGELOG.md entry")
            version, day, _ = match.groups()
            return version, date.fromisoformat(day)
    return "0.0.0", None


def next_version(version, bump):
    major, minor, patch = map(int, version.split("."))
    if bump == "major":
        return f"{major + 1}.0.0"
    if bump == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def build_release(changelog, fragments, day):
    if not fragments:
        return None
    ordered = sorted(fragments, key=lambda fragment: fragment.path)
    primary = max(ordered, key=lambda fragment: BUMP.index(fragment.bump))
    version = next_version(top_entry(changelog)[0], primary.bump)
    tags = dict.fromkeys(tag for fragment in ordered for tag in fragment.tags)
    items = [item for fragment in ordered for item in fragment.items]
    entry = "\n".join([f"## {version} — {day.isoformat()} — {primary.title}", " ".join(tags), *items])

    heading = re.search(r"^## ", changelog, re.MULTILINE)
    split = heading.start() if heading else len(changelog)
    intro, history = changelog[:split], changelog[split:]
    updated = (intro.rstrip("\n") + "\n\n" if intro else "") + entry + "\n"
    if history:
        updated += "\n" + history
    return version, updated


def manifest_versions(revision, path):
    name = PurePosixPath(path).name
    fields = JSON_VERSIONS.get(name) or TOML_VERSIONS[name]
    source = read_at(revision, path)
    load = json.loads if name in JSON_VERSIONS else tomllib.loads
    data = load(source) if source else {}
    versions = []
    for field in fields:
        value = data
        for key in field:
            value = value.get(key) if isinstance(value, dict) else None
        versions.append(value)
    return versions


def check_task(base, head):
    changed = changed_paths(base, head)
    for path in (CHANGELOG, RELEASE_COMMITS):
        if path in changed:
            raise ValueError(f"{path} cannot be changed in a task PR")
    for path in changed:
        if PurePosixPath(path).name not in MANIFESTS:
            continue
        previous = manifest_versions(base, path)
        current = manifest_versions(head, path)
        if previous == current:
            continue
        if not paths_at(base, path):
            initial, _ = top_entry(read_at(base, CHANGELOG))
            if all(value is None or value == initial for value in current):
                continue
        raise ValueError(f"{path}: release version fields are managed by release/next")
    fragments = [path for path in changed if path.startswith("changes/") and path.endswith(".md")]
    if len(fragments) != 1 or paths_at(base, fragments[0]):
        raise ValueError("A task PR must add exactly one new changes/<task>-<suffix>.md")
    parse_fragment(fragments[0], read_at(head, fragments[0]))


def generate_release_tree(base, fragments, day, root):
    """Run the hook in a clean checkout of base and stage the expected release tree."""
    version, changelog = build_release(read_at(base, CHANGELOG), fragments, day)
    subprocess.run(["bash", "scripts/release-version.sh", version], cwd=root, check=True)
    git("add", "-A", cwd=root)
    hook_tree = git("write-tree", cwd=root).strip()
    for path in changed_paths(base, hook_tree):
        if (PurePosixPath(path).name not in MANIFESTS | DERIVED_LOCKFILES
                or paths_at(base, path) != [path] or paths_at(hook_tree, path) != [path]):
            raise ValueError(f"{path}: the release version hook may only update existing manifests and lockfiles")
    for path in paths_at(hook_tree, "."):
        if PurePosixPath(path).name not in MANIFESTS:
            continue
        versions = manifest_versions(hook_tree, path)
        for previous, value in zip(manifest_versions(base, path), versions):
            if previous is None and value is None:
                continue
            if PurePosixPath(path).name == "Cargo.toml" and previous == value == {"workspace": True}:
                continue
            if value != version:
                raise ValueError(f"{path}: the release version hook must set the version to {version}")

    (root / CHANGELOG).write_text(changelog, encoding="utf-8")
    for fragment in fragments:
        (root / fragment.path).unlink()
    git("add", "-A", cwd=root)
    return version, git("write-tree", cwd=root).strip()


def check_release(base, head):
    fragments = fragments_at(base)
    if not fragments:
        raise ValueError("There are no fragments in main to release")
    if fragments_at(head):
        raise ValueError("This release must consume all fragments in main")
    changelog = read_at(head, CHANGELOG)
    _, day = top_entry(changelog)
    if not day:
        raise ValueError("The release must add a CHANGELOG.md entry")

    with TemporaryDirectory() as working:
        root = Path(working) / "main"
        git("worktree", "add", "--quiet", "--detach", str(root), base)
        try:
            _, expected_tree = generate_release_tree(base, fragments, day, root)
            if git("rev-parse", f"{head}^{{tree}}").strip() != expected_tree:
                unexpected = ", ".join(changed_paths(expected_tree, head))
                raise ValueError(f"The release differs from the expected tree: {unexpected}")
        finally:
            git("worktree", "remove", "--force", str(root))


def check_pr(merge, branch, source_repo, repo):
    if branch == RELEASE_BRANCH and source_repo == repo:
        check_release(f"{merge}^1", merge)
    else:
        head = f"{merge}^2"
        base = git("merge-base", f"{merge}^1", head).strip()
        check_task(base, head)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("check-pr", "top"))
    parser.add_argument("revision")
    args = parser.parse_args()
    if args.command == "top":
        print(top_entry(read_at(args.revision, CHANGELOG))[0])
    else:
        check_pr(args.revision, os.environ["PR_HEAD_REF"], os.environ["PR_HEAD_REPO"], os.environ["GITHUB_REPOSITORY"])


if __name__ == "__main__":
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
