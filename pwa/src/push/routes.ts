// Web Push routes for Hono: /key, /status, /subscription, /test. Every person sees and changes only their
// own subscriptions; the test notification goes, after a pause, to the device that asked for it.
import { Hono, type Context, type Env } from 'hono';
import type { PushStore } from './store.js';
import { sendPush, type PushMessage, type VapidKeys } from './send.js';

export type PushRoutesOptions<E extends Env = any> = {
  /** The signed-in person; null or undefined → 401. */
  user: (c: Context<E>) => string | number | null | undefined | Promise<string | number | null | undefined>;
  store: (c: Context<E>) => PushStore;
  /** Server secrets; undefined → push is switched off. */
  vapid: (c: Context<E>) => VapidKeys | undefined;
  /** The test notification. It shows on a locked screen: no personal data. */
  message?: PushMessage;
  /** Pause before the test, so the person can leave the app. Workers keep waitUntil alive for 30 s. */
  delayMs?: number;
  /** Which push services the server may call. */
  allowEndpoint?: (url: URL) => boolean;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<unknown>;
  waitUntil?: (c: Context<E>, work: Promise<unknown>) => void;
};

const HOSTS = ['fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com'];
const SUFFIXES = ['.push.apple.com', '.notify.windows.com'];

/** The push services of the browsers. The address comes from the client, and the server posts to it. */
export const isPushService = (url: URL) => url.protocol === 'https:' && !url.port && !url.username && !url.password
  && (HOSTS.includes(url.hostname) || SUFFIXES.some((s) => url.hostname.endsWith(s)));

const bytes = (value: unknown) => {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,200}={0,2}$/.test(value)) return null;
  try { return Uint8Array.from(atob(value.replace(/=+$/, '').replaceAll('-', '+').replaceAll('_', '/')), (ch) => ch.charCodeAt(0)); }
  catch { return null; }
};

export function pushRoutes<E extends Env = any>(options: PushRoutesOptions<E>) {
  const {
    message = { title: 'Тестовое уведомление', body: 'Уведомления на этом устройстве работают.', url: '/', tag: 'test' },
    delayMs = 15_000, allowEndpoint = isPushService, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)),
    waitUntil = (c: Context<E>, work: Promise<unknown>) => c.executionCtx.waitUntil(work),
  } = options;

  type Vars = { Variables: { pushUser: string } };
  const app = new Hono<Vars>();
  const outer = (c: Context<Vars>) => c as unknown as Context<E>;

  app.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      // Only our own pages: the browser sends Origin with every such request, and JSON cannot be sent by a plain form.
      if (c.req.header('Origin') !== new URL(c.req.url).origin) return c.json({ error: 'foreign_origin' }, 403);
      if (!c.req.header('Content-Type')?.startsWith('application/json')) return c.json({ error: 'json_required' }, 415);
    }
    const user = await options.user(outer(c));
    if (user === null || user === undefined || user === '') return c.json({ error: 'unauthorized' }, 401);
    c.set('pushUser', String(user));
    await next();
  });

  async function body(c: Context<Vars>) {
    const data = await c.req.json().catch(() => null) as { endpoint?: unknown; auth?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
    const endpoint = data?.endpoint;
    if (typeof endpoint !== 'string' || endpoint.length > 2048) return null;
    try { if (!allowEndpoint(new URL(endpoint))) return null; } catch { return null; }
    return { endpoint, auth: data!.auth, keys: data!.keys };
  }
  const store = (c: Context<Vars>) => options.store(outer(c));
  const off = (c: Context<Vars>) => c.json({ error: 'push_not_configured' }, 404);

  app.get('/key', (c) => {
    const vapid = options.vapid(outer(c));
    return vapid ? c.json({ publicKey: vapid.publicKey }) : off(c);
  });

  app.post('/status', async (c) => {
    const data = await body(c);
    if (!data) return c.json({ error: 'bad_subscription' }, 400);
    const record = await store(c).find(data.endpoint);
    if (!record) return c.json({ enabled: false });
    if (record.userId === c.get('pushUser')) return c.json({ enabled: true });
    // This browser is now used by someone else: the previous person's notifications must not come to it.
    if (data.auth === record.auth) await store(c).remove(data.endpoint);
    return c.json({ enabled: false });
  });

  app.put('/subscription', async (c) => {
    if (!options.vapid(outer(c))) return off(c);
    const data = await body(c);
    const p256dh = data?.keys?.p256dh, auth = data?.keys?.auth;
    const key = bytes(p256dh), secret = bytes(auth);
    if (!data || key?.length !== 65 || key[0] !== 4 || secret?.length !== 16) return c.json({ error: 'bad_subscription' }, 400);
    const record = await store(c).find(data.endpoint);
    // Someone else's address can be taken over only by the browser that holds its secret.
    if (record && record.userId !== c.get('pushUser') && record.auth !== auth) return c.json({ error: 'taken' }, 409);
    await store(c).save({ userId: c.get('pushUser'), endpoint: data.endpoint, p256dh: p256dh as string, auth: auth as string });
    return c.body(null, 204);
  });

  app.delete('/subscription', async (c) => {
    const data = await body(c);
    if (!data) return c.json({ error: 'bad_subscription' }, 400);
    const record = await store(c).find(data.endpoint);
    if (record?.userId === c.get('pushUser')) await store(c).remove(data.endpoint);
    return c.body(null, 204);
  });

  app.post('/test', async (c) => {
    const vapid = options.vapid(outer(c));
    if (!vapid) return off(c);
    const data = await body(c);
    if (!data) return c.json({ error: 'bad_subscription' }, 400);
    const subscriptions = store(c), user = c.get('pushUser');
    const mine = async () => {
      const record = await subscriptions.find(data.endpoint);
      return record?.userId === user ? record : null;
    };
    if (!await mine()) return c.json({ error: 'not_subscribed' }, 404);
    waitUntil(outer(c), (async () => {
      await sleep(delayMs);
      const record = await mine(); // switched off during the pause → nothing is sent
      if (!record) return;
      const result = await sendPush(record, message, vapid, options.fetch);
      if (result === 'gone') await subscriptions.remove(record.endpoint);
    })().catch((error) => console.error('web push failed:', error instanceof Error ? error.message : 'unknown')));
    return c.json({ delaySeconds: Math.round(delayMs / 1000) }, 202);
  });

  return app;
}
