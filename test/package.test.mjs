// What a project really gets: the packed tarball, unpacked into node_modules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from '../scripts/lib/tokens.mjs';

test('из tarball: все подпути импортируются, классы оболочки попадают в CSS проекта', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shmotka-tarball-'));
  try {
    const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', dir], { cwd: ROOT, encoding: 'utf8' }));
    const modules = join(dir, 'node_modules');
    mkdirSync(join(modules, 'shmotka'), { recursive: true });
    execFileSync('tar', ['-xzf', join(dir, filename), '-C', join(modules, 'shmotka'), '--strip-components=1']);
    for (const dep of ['react', 'react-dom', 'hono', 'lucide-react', '@block65/webcrypto-web-push', 'uint8array-extras', 'tailwindcss', 'daisyui', 'scheduler']) {
      if (!existsSync(join(ROOT, 'node_modules', dep))) continue;
      mkdirSync(dirname(join(modules, dep)), { recursive: true });
      symlinkSync(join(ROOT, 'node_modules', dep), join(modules, dep));
    }
    for (const left of ['pwa/src', 'test', 'scripts', 'examples/pwa-react-hono']) assert.ok(!existsSync(join(modules, 'shmotka', left)), `${left} не в пакете`);
    assert.ok(existsSync(join(modules, 'shmotka', 'examples', 'snippets', 'pwa', '15-pwa-menu.html')));
    assert.ok(existsSync(join(modules, 'shmotka', 'pwa', 'migrations', 'push_subscriptions.sql')));

    writeFileSync(join(dir, 'probe.mjs'), `
      const names = ['shmotka/pwa', 'shmotka/menu', 'shmotka/top-loader', 'shmotka/motion', 'shmotka/pwa/config', 'shmotka/pwa/react', 'shmotka/pwa/server', 'shmotka/pwa/push', 'shmotka/pwa/push/client'];
      const mods = await Promise.all(names.map((n) => import(n)));
      const [pwa, , , motion, config, react, server, push, client] = mods;
      console.log([pwa.connectPwa, config.definePwa, react.AppShell, react.PushSettings, server.htmlDocument, server.serviceWorker, push.pushRoutes, client.enablePush, motion.animate].map((f) => typeof f).join());
      console.log(import.meta.resolve('shmotka/pwa/migrations/push_subscriptions.sql').endsWith('.sql'));`);
    const out = execFileSync(process.execPath, ['probe.mjs'], { cwd: dir, encoding: 'utf8' }).trim().split('\n');
    assert.equal(out[0], Array(9).fill('function').join());
    assert.equal(out[1], 'true');
    execFileSync(process.execPath, [join(modules, 'shmotka', 'pwa', 'cli', 'shmotka-vapid.mjs'), '.dev.vars'], { cwd: dir, stdio: 'pipe' });
    assert.match(readFileSync(join(dir, '.dev.vars'), 'utf8'), /^VAPID_PUBLIC_KEY=[\w-]{87}\nVAPID_PRIVATE_KEY=[\w-]{43}\n$/);

    writeFileSync(join(dir, 'app.css'), '@import "tailwindcss" source(none);\n@plugin "daisyui" { themes: false; }\n@import "shmotka";\n@import "shmotka/pwa.css";\n');
    const cli = join(ROOT, 'node_modules', '@tailwindcss', 'cli', 'dist', 'index.mjs');
    execFileSync(process.execPath, [cli, '-i', 'app.css', '-o', 'out.css'], { cwd: dir, stdio: 'pipe' });
    const css = readFileSync(join(dir, 'out.css'), 'utf8');
    for (const cls of ['.modal-end', '.dock-active', '.menu-active', '.loading-spinner', '.progress-primary', 'standalone\\:hidden', '.btn-soft', 'bg-primary-soft']) {
      assert.ok(css.includes(cls), `нет ${cls}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('миграция примера — та же, что в пакете', () => {
  const read = (path) => readFileSync(join(ROOT, path), 'utf8');
  assert.equal(read('examples/pwa-react-hono/migrations/0001_push_subscriptions.sql'), read('pwa/migrations/push_subscriptions.sql'));
  assert.ok(read('examples/pwa-react-hono/package.json').includes(`"github:ast21/shmotka#v${JSON.parse(read('package.json')).version}"`));
});

test('собранный pwa/dist лежит в git: проекты ставят пакет из тега, а не из этой папки', () => {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.deepEqual(git('ls-files', '--others', '--ignored', '--exclude-standard', 'pwa/dist'), []);
  assert.ok(git('ls-files', 'pwa/dist').includes('pwa/dist/react/index.js'));
});
