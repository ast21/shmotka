import { Hono } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { html, raw } from 'hono/html';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { htmlDocument, serviceWorker, webManifest } from 'shmotka/pwa/server';
import { d1PushStore, pushRoutes, vapidFromEnv } from 'shmotka/pwa/push';
import { version } from '../package.json';
import { pwa, TITLES } from './app.config';
import { App } from './app';
import { BUILD } from './build';

type Env = { Bindings: { DB: D1Database; VAPID_PUBLIC_KEY?: string; VAPID_PRIVATE_KEY?: string; VAPID_SUBJECT?: string } };

const FONTS = ['inter-latin-wght-normal', 'inter-cyrillic-wght-normal', 'space-grotesk-latin-wght-normal', 'jetbrains-mono-latin-wght-normal', 'jetbrains-mono-cyrillic-wght-normal'];
const CSS = `/app.css?v=${BUILD}`;
const CLIENT = `/assets/client.js?v=${BUILD}`;

// Only public static files: pages and API answers never get into the cache.
const SW = serviceWorker({
  app: pwa,
  cacheKey: `${version}-${BUILD}`,
  css: CSS,
  statics: [CSS, CLIENT, '/favicon.svg', '/icon-192.png', '/apple-touch-icon.png', ...FONTS.map((f) => `/fonts/${f}.woff2`)],
  push: true,
});

// DEMO ONLY. Each browser counts as its own person, so anyone can try the notifications and sees only their
// own device. A real project takes the signed-in user here (Cloudflare Access, a session) — see README.
const DEVICE = 'demo_device';

const app = new Hono<Env>();

app.get('/health', (c) => c.json({ ok: true, version }, 200, { 'Cache-Control': 'no-store' }));
app.get('/manifest.webmanifest', (c) => c.body(JSON.stringify(webManifest(pwa)), 200, { 'Content-Type': 'application/manifest+json' }));
app.get('/sw.js', (c) => c.body(SW, 200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }));

app.route('/api/push', pushRoutes<Env>({
  user: (c) => getCookie(c, DEVICE),
  store: (c) => d1PushStore(c.env.DB),
  vapid: (c) => vapidFromEnv(c.env),
  message: { title: 'Тестовое уведомление', body: 'Уведомления на этом устройстве работают.', url: '/notifications', tag: 'test' },
}));

app.get('/api/slow', async (c) => {
  await new Promise((r) => setTimeout(r, 1200));
  return c.json({ time: new Date().toISOString().slice(11, 19) + ' UTC' }, 200, { 'Cache-Control': 'no-store' });
});

for (const path of Object.keys(TITLES)) {
  app.get(path, async (c) => {
    if (!getCookie(c, DEVICE)) {
      setCookie(c, DEVICE, crypto.randomUUID(), { httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Strict', path: '/', maxAge: 31536000 });
    }
    c.header('Cache-Control', 'no-store');
    const body = html`<div id="root" data-version="${version}">${raw(renderToString(createElement(App, { path, version })))}</div>
<script type="module" src="${CLIENT}"></script>`;
    return c.html(htmlDocument({ app: pwa, title: TITLES[path], css: CSS, body }));
  });
}

export default app;
