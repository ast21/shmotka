// The service worker as a string: the server answers it at /sw.js. It caches the listed public static
// files and nothing else — no pages, no API answers — shows an offline page, and (optionally) Web Push.
import { themeKey, themeScript } from '../theme.js';
import type { PwaConfig } from '../config.js';

export type ServiceWorkerOptions = {
  app: PwaConfig;
  /** Changes with every release (version, CSS hash): names the static cache. */
  cacheKey: string;
  /** The only things ever cached: exact paths of public static files on this site. */
  statics: string[];
  /** Stylesheet of the offline page, as listed in statics. */
  css: string;
  offline?: { title?: string; message?: string; writeMessage?: string; home?: string };
  /** Web Push: show notifications, open the app by a tap. */
  push?: boolean;
  /** Caches of older versions of the project to delete by exact name. */
  purge?: string[];
};

const WIFI_OFF = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/></svg>';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Only a public static file may be listed: a page or an API answer in the cache would outlive the person. */
function assertStatic(url: string) {
  const parsed = new URL(url, 'https://self.invalid');
  const path = parsed.pathname;
  if (!url.startsWith('/') || parsed.origin !== 'https://self.invalid' || path.startsWith('/api/') || path === '/sw.js' || !/\.[a-z0-9]+$/i.test(path)) {
    throw new Error(`serviceWorker: «${url}» не статический файл этого сайта — в кеш его нельзя`);
  }
}

const PUSH = (name: string, icon: string) => `
const APP_NAME = ${JSON.stringify(name)};
const APP_ICON = ${JSON.stringify(icon)};

// A tap may lead only to a page of this site, whatever the message says.
function safePath(value) {
  try {
    const url = new URL(typeof value === 'string' ? value : '/', location.origin);
    return url.origin === location.origin ? url.pathname + url.search + url.hash : '/';
  } catch (e) { return '/'; }
}

self.addEventListener('push', (event) => {
  let data = {};
  try { data = (event.data && event.data.json()) || {}; } catch (e) {}
  const text = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
  event.waitUntil(self.registration.showNotification(text(data.title, 120) || APP_NAME, {
    body: text(data.body, 300), icon: APP_ICON, tag: text(data.tag, 60) || undefined, data: { url: safePath(data.url) },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = safePath(event.notification.data && event.notification.data.url);
  const target = new URL(path, location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
    const open = windows.find((w) => w.url === target) || windows.find((w) => new URL(w.url).origin === location.origin);
    if (!open) return self.clients.openWindow(target);
    // The open app navigates itself, so it can protect what is typed in it.
    if (open.url !== target) open.postMessage({ type: 'shmotka:notification', url: path });
    return open.focus();
  }));
});
`;

export function serviceWorker(options: ServiceWorkerOptions): string {
  const { app, cacheKey, statics, css, offline = {}, push = false, purge = [] } = options;
  statics.forEach(assertStatic);
  if (!statics.includes(css)) throw new Error('serviceWorker: css страницы «Нет связи» должен быть в statics');

  const title = offline.title ?? 'Нет связи';
  const message = offline.message ?? 'Данные доступны при подключении к сети.';
  const writeMessage = offline.writeMessage ?? 'Не удалось получить подтверждение. После восстановления связи проверьте результат перед повтором.';
  const accent = typeof app.accent === 'string' ? `data-accent="${app.accent}"`
    : `style="--shm-accent:${app.accent.dark}${app.accent.light ? `;--shm-accent-light:${app.accent.light}` : ''}${app.accent.fg ? `;--shm-accent-fg:${app.accent.fg}` : ''}"`;
  const head = `<!doctype html><html lang="ru" ${accent} class="[@media(display-mode:standalone)]:touch-pan-x [@media(display-mode:standalone)]:touch-pan-y"><head><meta charset="utf-8">`
    + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + `<title>${escape(title)} — ${escape(app.name)}</title><script>${themeScript(themeKey(app.id))}</script><link rel="stylesheet" href="${escape(css)}"></head>`
    + '<body class="bg-base-100 text-base-content min-h-screen">'
    + '<main class="mx-auto flex max-w-xl flex-col items-center gap-3 px-4 pt-[calc(env(safe-area-inset-top)+4rem)] text-center">'
    + `<span class="grid size-14 place-items-center rounded-full bg-base-200 text-muted">${WIFI_OFF}</span>`
    + `<h1 class="font-display text-2xl font-bold">${escape(title)}</h1><p class="max-w-sm text-sm text-muted">`;
  const tail = `</p><a href="/" class="btn btn-soft btn-primary btn-sm mt-2">${escape(offline.home ?? 'На главную')}</a></main></body></html>`;

  return `// Generated by shmotka/pwa: only the listed static files are cached.
const STATIC_PREFIX = ${JSON.stringify(`${app.id}-static-`)};
const STATIC_CACHE = ${JSON.stringify(`${app.id}-static-${cacheKey}`)};
const STATIC = ${JSON.stringify(statics)};
const PURGE = ${JSON.stringify(purge)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE)
    .then((cache) => Promise.all(STATIC.map(async (url) => {
      const response = await fetch(new Request(url, { cache: 'reload' }));
      // A redirect is a sign-in page in front of the site, not the file.
      if (!response.ok || response.redirected) throw new Error('not cached: ' + url);
      await cache.put(url, response);
    })))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => PURGE.includes(key) || (key.startsWith(STATIC_PREFIX) && key !== STATIC_CACHE))
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

function offlinePage(message) {
  return new Response(${JSON.stringify(head)} + message + ${JSON.stringify(tail)}, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== location.origin || url.pathname === '/sw.js' || url.pathname === '/health' || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => offlinePage(request.method === 'GET'
      ? ${JSON.stringify(escape(message))}
      : ${JSON.stringify(escape(writeMessage))})));
    return;
  }
  if (request.method === 'GET' && STATIC.includes(url.pathname + url.search)) {
    event.respondWith(caches.open(STATIC_CACHE).then((cache) => cache.match(request)).then((response) => response || fetch(request)));
  }
});
${push ? PUSH(app.name, app.icon) : ''}`;
}
