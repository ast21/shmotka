import os
from datetime import date
from pathlib import Path
import tempfile
from subprocess import CompletedProcess
import unittest
from unittest.mock import patch

from prepare_release import REF, prepare, source_prs
from publish_release import publication_plan, publish
from release_changes import (
    CHANGELOG, RELEASE_COMMITS, build_release, check_pr, check_release, check_task,
    fragments_at, generate_release_tree, git,
    next_version, parse_fragment,
)

DAY = date(2026, 12, 19)
HISTORY = "# Журнал изменений\n\n## 0.0.0 — 2026-11-13 — Старт\n#старт\n- Создан проект\n"
FIRST = "changes/81-a3f9.md"
SECOND = "changes/83-4b2c.md"
PATCH = "---\nbump: patch\ntitle: Исправление\n---\n#общий #правки\n- Исправили ошибку\n"
MINOR = "---\nbump: minor\ntitle: Новая возможность: поиск\n---\n#общий #поиск\n- Добавили поиск\n"


class ReleaseChangesTest(unittest.TestCase):
    def test_selects_largest_bump_and_uses_its_title(self):
        fragments = [parse_fragment(FIRST, PATCH), parse_fragment(SECOND, MINOR)]
        version, changelog = build_release(HISTORY, reversed(fragments), DAY)
        self.assertEqual(version, "0.1.0")
        self.assertEqual(
            changelog,
            "# Журнал изменений\n\n## 0.1.0 — 2026-12-19 — Новая возможность: поиск\n"
            "#общий #правки #поиск\n- Исправили ошибку\n- Добавили поиск\n\n"
            + HISTORY.split("\n\n", 1)[1],
        )
        fragments.append(parse_fragment("changes/84-a.md", MINOR.replace("minor", "major")))
        self.assertEqual(build_release(HISTORY, fragments, DAY)[0], "1.0.0")

    def test_zero_major_requires_a_major_fragment(self):
        self.assertEqual(next_version("0.8.9", "patch"), "0.8.10")
        self.assertEqual(next_version("0.8.9", "minor"), "0.9.0")
        self.assertEqual(next_version("0.8.9", "major"), "1.0.0")
        self.assertEqual(next_version("2.7.5", "minor"), "2.8.0")

    def test_empty_set(self):
        self.assertIsNone(build_release(HISTORY, [], DAY))

    def test_invalid_fragment(self):
        for text in (PATCH.replace("patch", "fix"), PATCH.replace("#общий #правки", "tags"), PATCH.split("- ")[0]):
            with self.subTest(text=text), self.assertRaises(ValueError):
                parse_fragment(FIRST, text)
        with self.assertRaises(ValueError):
            parse_fragment("changes/81.md", PATCH)


class GitReleaseTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        previous = Path.cwd()
        os.chdir(folder.name)
        self.addCleanup(os.chdir, previous)
        git("init", "--quiet", "--initial-branch=main")
        git("config", "user.name", "Release test")
        git("config", "user.email", "release@example.com")
        git("config", "commit.gpgsign", "false")
        Path(CHANGELOG).write_text(HISTORY, encoding="utf-8")
        Path("package.json").write_text('{"name": "project", "version": "0.0.0"}')
        Path("changes").mkdir()
        Path("changes/.gitkeep").touch()
        Path("scripts").mkdir()
        Path("scripts/release-version.sh").write_text(
            "#!/usr/bin/env bash\n"
            "printf '{\"name\":\"project\",\"version\":\"%s\"}\\n' \"$1\" > package.json\n"
        )
        self.base = self.commit("Initial main")

    def commit(self, title):
        git("add", "-A")
        git("commit", "--quiet", "-m", title)
        return git("rev-parse", "HEAD").strip()

    def test_regular_pr_checks_fragment_and_version_fields(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        Path("package.json").write_text('{"version": "0.0.0", "name": "renamed"}')
        check_task(self.base, self.commit("Task PR"))
        Path("package.json").write_text('{"version": "0.0.1", "name": "renamed"}')
        with self.assertRaisesRegex(ValueError, "version fields"):
            check_task(self.base, self.commit("Manual bump"))

    def test_regular_pr_rejects_changelog_edits(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        Path(CHANGELOG).write_text(HISTORY.replace("0.0.0", "0.0.1"), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, CHANGELOG):
            check_task(self.base, self.commit("Manual changelog edit"))

    def test_release_check_fails_after_another_fragment_reaches_main(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        first = self.commit("First task")
        git("switch", "--quiet", "-c", "release/next")
        generate_release_tree(first, fragments_at(first), DAY, Path.cwd())
        self.commit("Outdated release")
        check_release(first, "HEAD")
        git("switch", "--quiet", "main")
        Path(SECOND).write_text(MINOR, encoding="utf-8")
        second = self.commit("Second task")
        git("merge", "--no-edit", "release/next")
        with self.assertRaisesRegex(ValueError, "consume all fragments"):
            check_release(second, "HEAD")

    def test_prepare_rerun_preserves_branch_and_updates_existing_pr(self):
        git("init", "--quiet", "--bare", ".git/test-remote")
        git("remote", "add", "origin", ".git/test-remote")
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        first = self.commit("First squash (#81)")
        git("push", "origin", "main")
        current = None
        actions = []

        def github_api(endpoint, *args):
            nonlocal current
            if "/commits/" in endpoint:
                number = 81 if f"/{first}/" in endpoint else 83
                return [[{"number": number, "base": {"ref": "main"}, "merged_at": "2026-12-19"}]]
            method = args[1]
            if method == "GET":
                return [current] if current else []
            actions.append(method)
            fields = dict(arg.split("=", 1) for arg in args[3::2])
            if fields.get("state") == "closed":
                current = None
            else:
                current = {"number": 84, **fields}
            return current

        with patch("prepare_release.api", side_effect=github_api):
            prepare("owner/repo")
            old_tip = git("ls-remote", "origin", REF)
            git("reset", "--hard", first)
            prepare("owner/repo")
            self.assertEqual(git("ls-remote", "origin", REF), old_tip)
            self.assertEqual(actions, ["POST"])
            git("reset", "--hard", first)
            Path(SECOND).write_text(MINOR, encoding="utf-8")
            second = self.commit("Second squash (#83)")
            git("push", "origin", "main")
            prepare("owner/repo")
            self.assertNotEqual(git("ls-remote", "origin", REF), old_tip)
            self.assertEqual(current["title"], "Release 0.1.0")
            self.assertIn('<!-- ideahub-release: {"prs":[81,83]} -->', current["body"])
            check_release(second, "HEAD")
            git("reset", "--soft", second)
            self.commit("Release 0.1.0 (#84)")
            git("push", "origin", "main")
            prepare("owner/repo")
            prepare("owner/repo")
            self.assertEqual(actions, ["POST", "PATCH", "PATCH"])
            self.assertIsNone(current)

    def test_release_branch_and_repository_must_match_exactly(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        base = self.commit("Task")
        git("switch", "--quiet", "-c", "test-release")
        generate_release_tree(base, fragments_at(base), DAY, Path.cwd())
        self.commit("Release")
        git("switch", "--quiet", "main")
        git("merge", "--no-ff", "--no-edit", "test-release")

        check_pr("HEAD", "release/next", "owner/repo", "owner/repo")
        for branch, repo in [("Release/Next", "owner/repo"), ("release/next", "fork/repo")]:
            with self.subTest(branch=branch, repo=repo), self.assertRaisesRegex(ValueError, CHANGELOG):
                check_pr("HEAD", branch, repo, "owner/repo")

    def test_release_rejects_wrong_version_and_unrelated_paths(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        base = self.commit("Task")
        generate_release_tree(base, fragments_at(base), DAY, Path.cwd())
        release = self.commit("Release")
        check_release(base, release)

        for path, contents in [
            ("package.json", '{"name": "project", "version": "9.9.9"}'),
            ("unrelated.txt", "extra file"),
            ("scripts/release-version.sh", "#!/bin/bash\nexit 0\n"),
        ]:
            with self.subTest(path=path):
                git("reset", "--hard", release)
                Path(path).write_text(contents)
                with self.assertRaisesRegex(ValueError, path):
                    check_release(base, self.commit("Unexpected release edit"))

    def test_release_rejects_invalid_hook_output(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        hook = Path("scripts/release-version.sh")
        hook.write_text("touch unrelated.txt\n")
        base = self.commit("Task with incorrect hook")
        with self.assertRaisesRegex(ValueError, "unrelated.txt"):
            generate_release_tree(base, fragments_at(base), DAY, Path.cwd())
        git("reset", "--hard", base)

        hook.write_text("printf '%s' '{\"version\":\"9.9.9\"}' > package.json\n")
        base = self.commit("Task with incorrect version")
        with self.assertRaisesRegex(ValueError, "must set the version to 0.0.1"):
            generate_release_tree(base, fragments_at(base), DAY, Path.cwd())

    def test_regular_pr_cannot_edit_backfill_commit_map(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        destination = Path(RELEASE_COMMITS)
        destination.parent.mkdir(exist_ok=True)
        destination.write_text(f"0.0.0 {self.base}\n")
        with self.assertRaisesRegex(ValueError, RELEASE_COMMITS):
            check_task(self.base, self.commit("Unauthorized backfill mapping"))

    def test_push_ignores_backfill_map_and_dispatch_validates_all_versions(self):
        Path(CHANGELOG).write_text(HISTORY.replace("0.0.0", "0.1.0"), encoding="utf-8")
        destination = Path(RELEASE_COMMITS)
        destination.parent.mkdir(exist_ok=True)
        for version in ("9.9.9", "0.0.0"):
            with self.subTest(version=version):
                destination.write_text(f"{version} {self.base}\n")
                head = self.commit("Release and invalid legacy metadata")
                plan = publication_plan("push", self.base, head)
                self.assertEqual([(entry["version"], sha) for entry, sha, _ in plan], [("0.1.0", head)])
                with self.assertRaisesRegex(ValueError, f"Backfill version {version}"):
                    publication_plan("workflow_dispatch", "", head)
                with self.assertRaisesRegex(ValueError, f"Backfill version {version}"):
                    publication_plan("workflow_dispatch", "", head, backfill_version=version, backfill_sha=self.base)
        plan = publication_plan("workflow_dispatch", "", head, backfill_version="0.1.0", backfill_sha=head)
        self.assertEqual([(entry["version"], sha) for entry, sha, _ in plan], [("0.1.0", head)])

    def test_source_lookup_retries_incomplete_response(self):
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        first = self.commit("First task")
        retry = [
            [],
            [[{"base": {"ref": "main"}, "number": 81}]],
            [[{"base": {"ref": "main"}, "number": 81, "merged_at": "2026-12-19"}]],
        ]
        with patch("prepare_release.api", side_effect=retry) as api, patch("prepare_release.sleep") as sleep:
            self.assertEqual(source_prs("owner/repo", first, fragments_at(first)), [81])
        self.assertEqual(api.call_count, 3)
        self.assertEqual([call.args for call in sleep.call_args_list], [(2,), (4,)])

    def test_prepare_fails_without_writing_if_one_source_pr_is_missing(self):
        git("init", "--quiet", "--bare", ".git/test-remote")
        git("remote", "add", "origin", ".git/test-remote")
        Path(FIRST).write_text(PATCH, encoding="utf-8")
        first = self.commit("First task")
        Path(SECOND).write_text(MINOR, encoding="utf-8")
        head = self.commit("Second task")
        git("push", "origin", "main")
        git("push", "origin", f"{first}:{REF}")
        existing_tip = git("ls-remote", "origin", REF)

        def github_api(endpoint, *args):
            if f"/{first}/pulls" in endpoint:
                return [[{"base": {"ref": "main"}, "number": 81, "merged_at": "2026-12-19"}]]
            if f"/{head}/pulls" in endpoint:
                return []
            self.assertEqual(args[1], "GET")
            return [{"number": 84}]

        with patch("prepare_release.api", side_effect=github_api) as api, patch("prepare_release.sleep"):
            with self.assertRaisesRegex(ValueError, SECOND):
                prepare("owner/repo")
        self.assertEqual(api.call_count, 6)
        self.assertEqual(git("ls-remote", "origin", REF), existing_tip)
        self.assertEqual(git("status", "--short"), "")

    def test_first_pr_can_initialize_only_to_the_changelog_version(self):
        for changelog, version in [("# Журнал изменений\n", "0.0.0"), (HISTORY.replace("0.0.0", "1.2.3"), "1.2.3")]:
            with self.subTest(version=version):
                git("reset", "--hard", self.base)
                Path("package.json").unlink()
                Path(CHANGELOG).write_text(changelog, encoding="utf-8")
                base = self.commit("Project before manifest initialization")
                Path(FIRST).write_text(MINOR, encoding="utf-8")
                Path("package.json").write_text(f'{{"name": "project", "version": "{version}"}}')
                check_task(base, self.commit("First PR with baseline version"))
                Path("package.json").write_text('{"name": "project", "version": "9.9.9"}')
                with self.assertRaisesRegex(ValueError, "version fields"):
                    check_task(base, self.commit("First PR with manually bumped version"))

    def test_delayed_push_does_not_explicitly_mark_old_release_latest(self):
        Path(CHANGELOG).write_text(HISTORY.replace("0.0.0", "0.1.0"), encoding="utf-8")
        first_release = self.commit("Release 0.1.0")
        Path(CHANGELOG).write_text(HISTORY.replace("0.0.0", "0.2.0"), encoding="utf-8")
        self.commit("Release 0.2.0")
        git("switch", "--quiet", "--detach", first_release)
        [(entry, sha, top)] = publication_plan("push", self.base, first_release)
        with patch("publish_release.git", return_value=""), patch("publish_release.subprocess.run") as gh:
            gh.side_effect = [CompletedProcess([], 1), CompletedProcess([], 0)]
            publish(entry, sha, top)
        create = gh.call_args.args[0]
        self.assertEqual(create[:6], ["gh", "release", "create", "v0.1.0", "--target", first_release])
        self.assertFalse(any(arg.startswith("--latest") for arg in create))
