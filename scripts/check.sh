#!/usr/bin/env bash
# All project checks in one place: CI runs this script on every PR.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m unittest discover -s .github/scripts # release automation (fragments, release PR, tags)
node scripts/build.mjs --check     # theme/shmotka.css matches theme/tokens.json
node scripts/check-contrast.mjs    # WCAG contrast in both themes for every accent
node scripts/build-pwa.mjs --check # pwa/dist matches pwa/src (types included)
node --test test/*.test.mjs        # colour maths, PWA kit, push, real builds from the packed tarball
node scripts/check-example.mjs     # clean start of examples/pwa-react-hono from the tarball
