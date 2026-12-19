"""Publish the main release on push, with an explicit manual backfill path."""
import os
import re
import subprocess

from release_changes import CHANGELOG, RELEASE_COMMITS, VERSION, git, read_at, top_entry
from release_notes import entries, known_commits, notes


def publication_plan(event, before, head, *, backfill_version="", backfill_sha=""):
    top, _ = top_entry(read_at(head, CHANGELOG))
    changelog = {entry["version"]: entry for entry in entries()}
    if event == "push":
        old = "0.0.0" if not before or before == "0" * 40 else top_entry(read_at(before, CHANGELOG))[0]
        if top in (old, "0.0.0"):
            return []
        return [(changelog[top], head, True)]

    if event != "workflow_dispatch":
        raise ValueError(f"Unsupported release event: {event}")
    if backfill_version or backfill_sha:
        if not backfill_version or not backfill_sha:
            raise ValueError("Provide both a version and a commit for backfill")
        targets = {backfill_version: backfill_sha}
    else:
        targets = known_commits(RELEASE_COMMITS)
        if top != "0.0.0" and top not in targets:
            pattern = f"^## {re.escape(top)} — "
            targets[top] = git("log", "-1", "--first-parent", "--format=%H", "-G", pattern, head, "--", CHANGELOG).strip()

    for version, sha in targets.items():
        if version == "0.0.0" or not re.fullmatch(VERSION, version) or version not in changelog:
            raise ValueError(f"Backfill version {version} must be a release in {CHANGELOG}")
        if (not re.fullmatch(r"[a-fA-F0-9]{40}", sha)
                or subprocess.run(["git", "merge-base", "--is-ancestor", sha, head]).returncode != 0
                or git("cat-file", "-t", sha).strip() != "commit"):
            raise ValueError(f"Backfill target for {version} must be a full commit SHA in main history")
    return [
        (changelog[version], targets[version], version == top)
        for version in reversed(changelog) if version in targets
    ]


def publish(entry, sha, top):
    version = entry["version"]
    tag = f"v{version}"
    ref = f"refs/tags/{tag}"
    exists = subprocess.run(["gh", "release", "view", tag], capture_output=True)
    # GitHub keeps any existing tag even when --target is supplied.
    tagged = bool(git("ls-remote", "--refs", "origin", ref).strip())
    if tagged:
        git("fetch", "--no-tags", "origin", ref)
        if git("rev-parse", "FETCH_HEAD^{commit}").strip() != sha.lower():
            raise ValueError(f"{tag} already points to a different commit")
    if exists.returncode == 0:
        if not tagged:
            raise ValueError(f"{tag} has a release without a remote tag")
        print(f"{tag}: already released")
        return

    title = f"{version} — {entry['title'] or 'Обновление'}"
    command = ["gh", "release", "create", tag, "--target", sha, "--title", title, "--notes-file", "-"]
    if not top:
        command.append("--latest=false")
    subprocess.run(command, input=notes(entry) + "\n", text=True, check=True)
    print(f"{tag}: released on {sha}")


if __name__ == "__main__":
    try:
        for entry, sha, top in publication_plan(
            os.environ["GITHUB_EVENT_NAME"], os.environ.get("BEFORE", ""), os.environ["GITHUB_SHA"],
            backfill_version=os.environ.get("BACKFILL_VERSION", ""),
            backfill_sha=os.environ.get("BACKFILL_SHA", ""),
        ):
            publish(entry, sha, top)
    except (ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
