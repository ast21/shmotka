// Web Push of shmotka/pwa: who may see and push which device, and that the message the push service
// gets can be read only by that device. The encryption is checked by decrypting it with node:crypto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, createDecipheriv, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Hono } from 'hono';
import { pushRoutes, isPushService, memoryPushStore, sqlPushStore, vapidFromEnv, generateVapidKeys } from '../pwa/dist/push/index.js';
import { ROOT } from '../scripts/lib/tokens.mjs';

const ORIGIN = 'https://app.test';
const vapid = { ...await generateVapidKeys(), subject: 'https://app.test' };

/** A browser subscription with real keys, and what its device can read. */
function device(endpoint = `https://web.push.apple.com/${randomBytes(12).toString('hex')}`) {
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const auth = randomBytes(16);
  return {
    endpoint,
    keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: auth.toString('base64url') },
    // RFC 8291 + RFC 8188, from the side of the receiver.
    read(body) {
      const data = Buffer.from(body);
      const salt = data.subarray(0, 16), keyLength = data[20], sender = data.subarray(21, 21 + keyLength);
      const sealed = data.subarray(21 + keyLength);
      const info = Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), sender]);
      const ikm = Buffer.from(hkdfSync('sha256', ecdh.computeSecret(sender), auth, info, 32));
      const cek = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16));
      const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
      const decipher = createDecipheriv('aes-128-gcm', cek, nonce);
      decipher.setAuthTag(sealed.subarray(-16));
      const plain = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
      return JSON.parse(plain.subarray(0, plain.lastIndexOf(2)).toString('utf8'));
    },
  };
}

function setup({ keys = vapid, answer = () => new Response(null, { status: 201 }), store = memoryPushStore() } = {}) {
  const sent = [], pauses = [], work = [];
  const env = { release: null };
  const app = new Hono();
  app.route('/api/push', pushRoutes({
    user: (c) => c.req.header('X-User'),
    store: () => store,
    vapid: () => keys,
    message: { title: 'Тест', body: 'Без личных данных', url: '/notifications' },
    sleep: (ms) => { pauses.push(ms); return env.held ?? Promise.resolve(); },
    fetch: async (url, init) => { sent.push({ url, init }); return answer(url); },
    waitUntil: (c, promise) => work.push(promise),
  }));
  const call = (user, method, path, body, headers = {}) => app.request(`${ORIGIN}/api/push${path}`, {
    method,
    headers: { ...(user ? { 'X-User': user } : {}), ...(method === 'GET' ? {} : { Origin: ORIGIN, 'Content-Type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const enabled = async (user, d) => (await (await call(user, 'POST', '/status', { endpoint: d.endpoint, auth: d.keys.auth })).json()).enabled;
  return Object.assign(env, { app, call, enabled, store, sent, pauses, done: () => Promise.all(work) });
}

const subscribe = (env, user, d) => env.call(user, 'PUT', '/subscription', { endpoint: d.endpoint, keys: d.keys });

test('тестовый пуш: после паузы 15 секунд, только на устройство, которое просило, и читает его только оно', async () => {
  const env = setup();
  const phone = device(), laptop = device('https://fcm.googleapis.com/fcm/send/laptop');
  assert.equal((await subscribe(env, '1', phone)).status, 204);
  assert.equal((await subscribe(env, '1', laptop)).status, 204);

  const response = await env.call('1', 'POST', '/test', { endpoint: phone.endpoint });
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { delaySeconds: 15 });
  await env.done();
  assert.deepEqual(env.pauses, [15000]);
  assert.deepEqual(env.sent.map((s) => s.url), [phone.endpoint]);

  const { init } = env.sent[0];
  assert.equal(init.method, 'post');
  assert.equal(init.redirect, 'manual');
  assert.equal(init.headers['content-encoding'], 'aes128gcm');
  assert.deepEqual(phone.read(init.body), { title: 'Тест', body: 'Без личных данных', url: '/notifications' });
  assert.throws(() => laptop.read(init.body));

  // VAPID (RFC 8292): signed for this push service by the server key.
  const [, token, key] = /^vapid t=([^,]+), k=(.+)$/.exec(init.headers.authorization);
  assert.equal(key, vapid.publicKey);
  const [head, payload, signature] = token.split('.');
  const raw = Buffer.from(key, 'base64url');
  const publicKey = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } });
  assert.ok(verify('sha256', Buffer.from(`${head}.${payload}`), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
  const claims = JSON.parse(Buffer.from(payload, 'base64url'));
  assert.equal(claims.aud, 'https://web.push.apple.com');
  assert.equal(claims.sub, vapid.subject);
});

test('чужую подписку нельзя увидеть, удалить, получить на неё пуш или забрать', async () => {
  const env = setup();
  const phone = device();
  await subscribe(env, '1', phone);

  assert.equal((await env.call('2', 'POST', '/test', { endpoint: phone.endpoint })).status, 404);
  assert.equal((await env.call('2', 'DELETE', '/subscription', { endpoint: phone.endpoint })).status, 204);
  // Knowing the address alone is not enough: not to take it over and not to switch it off.
  const forged = { ...device(), endpoint: phone.endpoint };
  assert.equal((await subscribe(env, '2', forged)).status, 409);
  assert.equal(await env.enabled('2', forged), false);
  await env.done();
  assert.equal(env.sent.length, 0);
  assert.equal(await env.enabled('1', phone), true);
});

test('тот же браузер у другого человека: статус «выключено», прежняя подписка снимается; включение переносит её', async () => {
  const env = setup();
  const phone = device();
  await subscribe(env, '1', phone);
  assert.equal(await env.enabled('2', phone), false);
  assert.equal(await env.store.find(phone.endpoint), null);

  await subscribe(env, '1', phone);
  assert.equal((await subscribe(env, '2', phone)).status, 204);
  assert.equal((await env.store.find(phone.endpoint)).userId, '2');
  assert.equal(await env.enabled('1', phone), false);
});

test('отписка во время паузы отменяет отправку', async () => {
  const env = setup();
  let release;
  env.held = new Promise((r) => { release = r; });
  const phone = device();
  await subscribe(env, '1', phone);
  assert.equal((await env.call('1', 'POST', '/test', { endpoint: phone.endpoint })).status, 202);
  assert.equal((await env.call('1', 'DELETE', '/subscription', { endpoint: phone.endpoint })).status, 204);
  release();
  await env.done();
  assert.equal(env.sent.length, 0);
});

test('отозванная подписка (410) забывается, другая ошибка службы — нет', async (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  for (const [status, kept] of [[410, false], [404, false], [500, true], [301, true]]) {
    const env = setup({ answer: () => new Response(null, { status }) });
    const phone = device();
    await subscribe(env, '1', phone);
    await env.call('1', 'POST', '/test', { endpoint: phone.endpoint });
    await env.done();
    assert.equal(!!await env.store.find(phone.endpoint), kept, `ответ ${status}`);
  }
  assert.ok(errors.mock.calls.every((c) => !String(c.arguments).includes('http')), 'адрес подписки в журнал не пишется');
});

test('без входа — 401, чужой источник и не-JSON отклоняются', async () => {
  const env = setup();
  const phone = device();
  const body = { endpoint: phone.endpoint, keys: phone.keys };
  assert.equal((await env.call(null, 'GET', '/key')).status, 401);
  assert.equal((await env.call(null, 'PUT', '/subscription', body)).status, 401);
  assert.equal((await env.call('1', 'PUT', '/subscription', body, { Origin: 'https://evil.test' })).status, 403);
  assert.equal((await env.app.request(`${ORIGIN}/api/push/subscription`, { method: 'PUT', headers: { 'X-User': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).status, 403);
  assert.equal((await env.call('1', 'PUT', '/subscription', body, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal(await env.store.find(phone.endpoint), null);
});

test('сервер обращается только к службам уведомлений браузеров', async () => {
  const env = setup();
  const d = device();
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://169.254.169.254/', 'https://evil.test/push',
    'https://fcm.googleapis.com.evil.test/x', 'https://user:pass@web.push.apple.com/x', 'https://web.push.apple.com:8443/x', 'https://push.apple.com/x', 'ftp://x', 'нет']) {
    assert.equal((await env.call('1', 'PUT', '/subscription', { endpoint, keys: d.keys })).status, 400, endpoint);
  }
  for (const host of ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'wns2-par02p.notify.windows.com']) {
    assert.ok(isPushService(new URL(`https://${host}/x`)), host);
  }
  for (const keys of [{ p256dh: 'AAAA', auth: d.keys.auth }, { p256dh: d.keys.p256dh, auth: 'AAAA' }, {}]) {
    assert.equal((await env.call('1', 'PUT', '/subscription', { endpoint: d.endpoint, keys })).status, 400);
  }
});

test('без ключей VAPID push выключен: ни ключа, ни подписки, ни отправки', async () => {
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b' }), undefined);
  assert.deepEqual(vapidFromEnv({ VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_SUBJECT: 'c' }), { publicKey: 'a', privateKey: 'b', subject: 'c' });
  const env = setup({ keys: null });
  const d = device();
  assert.equal((await env.call('1', 'GET', '/key')).status, 404);
  assert.equal((await subscribe(env, '1', d)).status, 404);
  assert.equal((await env.call('1', 'POST', '/test', { endpoint: d.endpoint })).status, 404);
  assert.equal((await env.call('1', 'DELETE', '/subscription', { endpoint: d.endpoint })).status, 204, 'отключиться можно всегда');
});

test('подписки в SQLite по миграции из пакета', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(ROOT, 'pwa', 'migrations', 'push_subscriptions.sql'), 'utf8'));
  const store = sqlPushStore({
    async all(sql, params = []) { return db.prepare(sql).all(...params); },
    async run(sql, params = []) { db.prepare(sql).run(...params); },
  });
  const record = { userId: '7', endpoint: 'https://web.push.apple.com/a', p256dh: 'p', auth: 'a' };
  assert.equal(await store.find(record.endpoint), null);
  await store.save(record);
  await store.save({ ...record, userId: '8' });
  assert.deepEqual(await store.find(record.endpoint), { ...record, userId: '8' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').get().n, 1);
  await store.remove(record.endpoint);
  assert.equal(await store.find(record.endpoint), null);
});
