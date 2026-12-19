"""Update release/next from the freshly checked out main and maintain its PR."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
from time import sleep

from release_changes import (
    CHANGELOG, RELEASE_BRANCH as BRANCH, fragments_at, generate_release_tree, git, read_at, top_entry,
)

REF = f"refs/heads/{BRANCH}"


def api(endpoint, *args):
    output = subprocess.check_output(["gh", "api", endpoint, *args])
    return json.loads(output)


def source_prs(repo, base, fragments):
    numbers = set()
    for fragment in fragments:
        sha = git("log", "-1", "--format=%H", "--diff-filter=A", base, "--", fragment.path).strip()
        endpoint = f"repos/{repo}/commits/{sha}/pulls"
        for delay in (0, 2, 4, 8):
            if delay:
                sleep(delay)
            try:
                pages = api(endpoint, "--paginate", "--slurp")
            except (subprocess.CalledProcessError, json.JSONDecodeError):
                continue
            merged = {
                pr["number"] for page in pages or [] if isinstance(page, list) for pr in page
                if isinstance(pr, dict) and (pr.get("base") or {}).get("ref") == "main" and pr.get("merged_at")
                and isinstance(pr.get("number"), int) and pr["number"] > 0
            }
            if merged:
                numbers.update(merged)
                break
        else:
            raise ValueError(f"No merged source PR found for {fragment.path} ({sha})")
    return sorted(numbers)


def update_pr(endpoint, current, version, numbers):
    title = f"Release {version}"
    metadata = json.dumps({"prs": numbers}, separators=(",", ":"))
    body = (
        "Автоматически собранный релиз. После прохождения CI используйте squash-merge.\n\n"
        f"<!-- ideahub-release: {metadata} -->"
    )
    fields = ("-f", f"title={title}", "-f", f"body={body}")
    if not current:
        api(endpoint, "--method", "POST", "-f", f"head={BRANCH}", "-f", "base=main", *fields)
    elif current["title"] != title or current["body"] != body:
        api(f"{endpoint}/{current['number']}", "--method", "PATCH", *fields)


def main_advanced(base):
    remote = git("ls-remote", "--refs", "origin", "refs/heads/main").split()
    if remote and remote[0] == base:
        return False
    print("main advanced during release preparation; the next run will use its new tip")
    return True


def prepare(repo):
    base = git("rev-parse", "HEAD").strip()
    endpoint = f"repos/{repo}/pulls"
    owner = repo.split("/")[0]
    opened = api(endpoint, "--method", "GET", "-f", "state=open", "-f", "base=main", "-f", f"head={owner}:{BRANCH}")
    current = opened[0] if opened else None
    fragments = fragments_at(base)
    if not fragments:
        if current and not main_advanced(base):
            api(f"{endpoint}/{current['number']}", "--method", "PATCH", "-f", "state=closed")
        print("No changes to release")
        return

    remote = git("ls-remote", "--refs", "origin", REF).split()
    previous = ""
    if remote:
        git("fetch", "--no-tags", "origin", REF)
        previous = git("rev-parse", "FETCH_HEAD").strip()

    day = datetime.now(timezone.utc).date()
    same_base = previous and git("show", "-s", "--format=%P", previous).strip() == base
    if same_base:
        _, previous_day = top_entry(read_at(previous, CHANGELOG))
        day = previous_day or day
    numbers = source_prs(repo, base, fragments)
    version, tree = generate_release_tree(base, fragments, day, Path.cwd())
    if main_advanced(base):
        return
    if not same_base or git("rev-parse", f"{previous}^{{tree}}").strip() != tree:
        git("commit", "-m", f"Release {version}")
        # The lease uses the commit we inspected, even if a background fetch updates origin.
        git("push", f"--force-with-lease={REF}:{previous}", "origin", f"HEAD:{REF}")
    update_pr(endpoint, current, version, numbers)
    print(f"Release {version} prepared on {base}")


if __name__ == "__main__":
    try:
        prepare(os.environ["GITHUB_REPOSITORY"])
    except (ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
