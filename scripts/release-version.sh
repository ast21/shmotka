#!/usr/bin/env bash
# Called in the release worktree as release-version.sh X.Y.Z (see .github/scripts/release_changes.py).
# Sets the version everywhere it must equal the release tag: package.json and package-lock.json
# (consumers install `github:ast21/shmotka#vX.Y.Z`; the showcase prints package.json's version)
# and the example's manifest, whose package.json pins the same tag.
# Only existing manifests are touched; generated files (theme/shmotka.css, pwa/dist) carry no version.
set -euo pipefail
version="${1:?Usage: release-version.sh X.Y.Z}"
cd "$(dirname "$0")/.."
node --input-type=module - "$version" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const version = process.argv[2];
const edit = (path, fn) => {
  const source = readFileSync(path, 'utf8');
  const data = JSON.parse(source);
  fn(data);
  writeFileSync(path, JSON.stringify(data, null, 2) + (source.endsWith('\n') ? '\n' : ''));
};
edit('package.json', (p) => { p.version = version; });
edit('package-lock.json', (l) => { l.version = version; l.packages[''].version = version; });
edit('examples/pwa-react-hono/package.json', (p) => {
  p.version = version;
  for (const field of ['dependencies', 'devDependencies']) {
    if (p[field]?.shmotka) p[field].shmotka = `github:ast21/shmotka#v${version}`;
  }
});
JS
