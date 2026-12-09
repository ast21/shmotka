// Compiles pwa/src (TypeScript, React) into pwa/dist: plain JS and types. The result is committed, because
// projects install Shmotka straight from a git tag and nothing is built there.
//   node scripts/build-pwa.mjs          write pwa/dist
//   node scripts/build-pwa.mjs --check  fail if pwa/dist is out of date (CI)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/tokens.mjs';

const DIST = join(ROOT, 'pwa', 'dist');
const check = process.argv.includes('--check');
const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

const files = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }) : [])
  .filter((f) => statSync(join(dir, f)).isFile()).sort();

// Inside pwa/ so that relative imports of ../js resolve the same as from the committed pwa/dist.
const out = check ? mkdtempSync(join(ROOT, 'pwa', '.check-')) : DIST;
try {
  if (!check) rmSync(DIST, { recursive: true, force: true });
  execFileSync(process.execPath, [tsc, '-p', join(ROOT, 'pwa', 'tsconfig.json'), '--outDir', out], { stdio: 'inherit' });
  if (check) {
    const built = files(out), committed = files(DIST);
    const stale = built.join() !== committed.join()
      || built.some((f) => readFileSync(join(out, f), 'utf8') !== readFileSync(join(DIST, f), 'utf8'));
    if (stale) {
      console.error('pwa/dist устарел: запустите npm run build и закоммитьте результат.');
      process.exitCode = 1;
    } else console.log('pwa/dist актуален');
  } else console.log(`Записан ${relative(ROOT, DIST)}`);
} finally {
  if (check) rmSync(out, { recursive: true, force: true });
}
