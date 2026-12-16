// The browser side of push against a tiny fake browser: permission, subscription, the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pushSupport, pushState, enablePush, disablePush, testPush } from '../pwa/dist/push/client.js';

const KEY = Buffer.alloc(65, 4).toString('base64url');

function browser({ ua = 'Chrome', standalone = false, app = false, permission = 'default', answer = 'granted', subscription = null, push = true, server = {} } = {}) {
  const log = [];
  let current = subscription;
  const make = (endpoint, key = KEY) => ({
    endpoint,
    options: { applicationServerKey: Uint8Array.from(Buffer.from(key, 'base64url')).buffer },
    toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }),
    async unsubscribe() { log.push(`unsubscribe ${endpoint}`); current = null; return true; },
  });
  let n = 0;
  const manager = {
    async getSubscription() { return current; },
    async subscribe(options) { assert.equal(options.userVisibleOnly, true); current = make(`https://push/${++n}`); log.push('subscribe'); return current; },
  };
  const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const nav = { userAgent: ua, platform: '', maxTouchPoints: 0, standalone };
  if (push) nav.serviceWorker = { ready: Promise.resolve({ pushManager: manager }) };
  set('navigator', nav);
  const Notification = { permission, async requestPermission() { log.push('permission'); this.permission = answer; return answer; } };
  set('Notification', Notification);
  set('window', { matchMedia: () => ({ matches: standalone }), Notification, ...(push ? { PushManager: {} } : {}) });
  set('document', { documentElement: { hasAttribute: (name) => app && name === 'data-shm-app' } });
  set('fetch', async (url, init) => {
    log.push(`${init.method} ${url}`);
    const reply = server[`${init.method} ${url}`];
    const [status, body] = reply ? (typeof reply === 'function' ? reply() : reply) : [204];
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });
  return { log, make };
}

const KEYED = { 'GET /api/push/key': [200, { publicKey: KEY }] };

test('на iPhone во вкладке Safari — подсказка установить приложение, без запросов', async () => {
  const env = browser({ ua: 'iPhone', push: false });
  assert.equal(pushSupport(), 'install');
  assert.deepEqual(await pushState(), { state: 'install' });
  assert.deepEqual(env.log, []);
  browser({ ua: 'iPhone', standalone: true });
  assert.equal(pushSupport(), 'ok');
  browser({ push: false });
  assert.equal(pushSupport(), 'unsupported');
});

test('iOS-оболочка (data-shm-app на <html>): веб-push нет даже при наличии API — unsupported', async () => {
  const env = browser({ ua: 'iPhone', app: true, push: false });
  assert.equal(pushSupport(), 'unsupported');
  assert.deepEqual(await pushState(), { state: 'unsupported' });
  assert.deepEqual(env.log, []);
  browser({ ua: 'iPhone', app: true });
  assert.equal(pushSupport(), 'unsupported');
  browser({ app: true });
  assert.equal(pushSupport(), 'unsupported');
});

test('состояние: не настроено, запрещено, выключено, включено только когда подписка своя', async () => {
  browser({ server: { 'GET /api/push/key': [404, {}] } });
  assert.deepEqual(await pushState(), { state: 'unavailable' });
  browser({ permission: 'denied', server: KEYED });
  assert.equal((await pushState()).state, 'denied');
  browser({ permission: 'granted', server: KEYED });
  assert.equal((await pushState()).state, 'off');
  for (const enabled of [true, false]) {
    const env = browser({ permission: 'granted', server: { ...KEYED, 'POST /api/push/status': [200, { enabled }] } });
    await globalThis.navigator.serviceWorker.ready.then((r) => r.pushManager.subscribe({ userVisibleOnly: true }));
    assert.equal((await pushState()).state, enabled ? 'on' : 'off');
    assert.ok(env.log.includes('POST /api/push/status'));
  }
});

test('включение: сначала разрешение (нужно касание), потом подписка и сервер; отказ ничего не создаёт', async () => {
  const env = browser();
  assert.equal(await enablePush(KEY), 'on');
  assert.deepEqual(env.log, ['permission', 'subscribe', 'PUT /api/push/subscription']);
  const refused = browser({ answer: 'denied' });
  assert.equal(await enablePush(KEY), 'denied');
  assert.deepEqual(refused.log, ['permission']);
});

test('занятый адрес (409) — новая подписка; прежний ключ сервера — тоже', async () => {
  let first = true;
  const env = browser({ server: { 'PUT /api/push/subscription': () => { const s = first ? 409 : 204; first = false; return [s, {}]; } } });
  assert.equal(await enablePush(KEY), 'on');
  assert.deepEqual(env.log.filter((l) => !l.startsWith('PUT')), ['permission', 'subscribe', 'unsubscribe https://push/1', 'subscribe']);

  const old = browser({ permission: 'granted' });
  const stale = old.make('https://push/old', Buffer.alloc(65, 5).toString('base64url'));
  const registration = await globalThis.navigator.serviceWorker.ready;
  registration.pushManager.getSubscription = async () => stale;
  await enablePush(KEY);
  assert.deepEqual(old.log.slice(0, 3), ['permission', 'unsubscribe https://push/old', 'subscribe']);
});

test('отключение отписывает устройство, даже если сервер недоступен; тест — только с подпиской', async () => {
  const env = browser({ server: { 'DELETE /api/push/subscription': () => { throw new Error('offline'); } } });
  await assert.rejects(testPush(), /выключены/);
  await enablePush(KEY);
  await disablePush();
  assert.deepEqual(env.log.slice(-2), ['unsubscribe https://push/1', 'DELETE /api/push/subscription']);
  browser({ server: { 'POST /api/push/test': [202, { delaySeconds: 15 }] } });
  await enablePush(KEY);
  assert.equal(await testPush(), 15);
});
