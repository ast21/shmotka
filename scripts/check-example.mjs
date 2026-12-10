// A clean start of examples/pwa-react-hono from the packed tarball, as a new project gets it:
// install, build, typecheck, then `wrangler dev` with a local D1 and a few requests.
// Needs the network for npm install. `--keep` leaves the copy and prints where it is.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib/tokens.mjs';

const EXAMPLE = join(ROOT, 'examples', 'pwa-react-hono');
const keep = process.argv.includes('--keep');
const dir = mkdtempSync(join(tmpdir(), 'shmotka-example-'));
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const run = (command, args) => execFileSync(command, args, { cwd: dir, env, stdio: 'inherit' });

const freePort = () => new Promise((resolve) => {
  const server = createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

let worker;
try {
  const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', dir], { cwd: ROOT, encoding: 'utf8' }));
  cpSync(EXAMPLE, dir, { recursive: true, filter: (path) => !/[\\/](node_modules|\.wrangler|\.dev\.vars$)/.test(path) });
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  pkg.dependencies.shmotka = `file:./${filename}`;
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));

  run('npm', ['install', '--no-audit', '--no-fund']);
  run('npm', ['run', 'typecheck']);
  writeFileSync(join(dir, '.dev.vars'), readFileSync(join(dir, '.dev.vars.example')));
  run('npm', ['run', 'vapid']);
  run('npm', ['run', 'db:migrate:local']);

  const port = await freePort();
  worker = spawn(join(dir, 'node_modules', '.bin', 'wrangler'), ['dev', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(await freePort())],
    { cwd: dir, env, stdio: 'inherit', detached: true });
  const origin = `http://127.0.0.1:${port}`;
  const get = (path, init) => fetch(origin + path, init);
  for (let i = 0; ; i++) {
    try { if ((await get('/health')).ok) break; } catch { /* not listening yet */ }
    if (i > 120) throw new Error('wrangler dev did not answer');
    await new Promise((r) => setTimeout(r, 500));
  }

  const home = await get('/');
  const page = await home.text();
  assert.equal(home.status, 200);
  assert.equal(home.headers.get('cache-control'), 'no-store');
  const cookie = home.headers.get('set-cookie').split(';')[0];
  for (const part of ['data-shm-pwa-manual', 'data-shm-menu-open="app-menu"', 'data-shm-dock', '<title>Главная — Мой проект</title>']) assert.ok(page.includes(part), part);
  assert.ok((await (await get('/notifications')).text()).includes('aria-label="Уведомления"'));
  assert.equal((await (await get('/manifest.webmanifest')).json()).name, 'Мой проект');
  const sw = await (await get('/sw.js')).text();
  assert.ok(sw.includes("addEventListener('push'"));
  const statics = JSON.parse(/const STATIC = (\[.*?\]);/.exec(sw)[1]);
  for (const url of statics) {
    const response = await get(url, { redirect: 'manual' });
    assert.equal(response.status, 200, `статика ${url}`);
  }
  assert.ok((await (await get(statics[0])).text()).includes('.modal-start'), 'классы оболочки в CSS');

  const push = (path, method, body, who = cookie) => get(`/api/push${path}`, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json', ...(who ? { Cookie: who } : {}) }, body: body && JSON.stringify(body),
  });
  const subscription = { endpoint: 'https://web.push.apple.com/example', keys: { p256dh: Buffer.alloc(65, 4).toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') } };
  assert.equal((await push('/key', 'GET', undefined, null)).status, 401);
  assert.equal((await push('/key', 'GET')).status, 200);
  assert.equal((await push('/subscription', 'PUT', subscription)).status, 204);
  const status = async (who) => (await (await push('/status', 'POST', { endpoint: subscription.endpoint }, who)).json()).enabled;
  assert.equal(await status(cookie), true);
  assert.equal(await status('demo_device=someone-else'), false);
  assert.equal((await push('/test', 'POST', { endpoint: subscription.endpoint }, 'demo_device=someone-else')).status, 404);
  assert.equal((await push('/subscription', 'DELETE', { endpoint: subscription.endpoint })).status, 204);
  assert.equal(await status(cookie), false);
  console.log('Пример из tarball: установка, сборка, типы и локальный запуск — в порядке.');
} finally {
  if (worker?.pid) { try { process.kill(-worker.pid, 'SIGKILL'); } catch { /* already gone */ } }
  if (keep) console.log(`Копия примера: ${dir}`);
  else rmSync(dir, { recursive: true, force: true });
}
