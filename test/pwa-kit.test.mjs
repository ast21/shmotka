// The PWA kit: document and manifest, the service worker run against a fake worker scope, the shell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { House, Bell } from 'lucide-react';
import { html } from 'hono/html';
import { definePwa } from '../pwa/dist/config.js';
import { htmlDocument, webManifest, serviceWorker, THEME_COLORS } from '../pwa/dist/server/index.js';
import { AppShell, ModeMark, TopLoader, nextRun } from '../pwa/dist/react/index.js';
import { loadTokens } from '../scripts/lib/tokens.mjs';

const app = definePwa({
  id: 'demo', name: 'Демо <1>', accent: 'inbox', icon: '/icon-192.png',
  menu: [{ id: 'home', href: '/', label: 'Главная', icon: House }, { href: '/notifications', label: 'Уведомления', icon: Bell }],
});

test('definePwa проверяет id, имя, свой путь значка и цвета', () => {
  assert.throws(() => definePwa({ ...app, id: 'Дем о' }));
  assert.throws(() => definePwa({ ...app, name: '' }));
  assert.throws(() => definePwa({ ...app, icon: 'https://cdn.test/i.png' }));
  assert.throws(() => definePwa({ ...app, icon: '//cdn.test/i.png' }));
  assert.throws(() => definePwa({ ...app, accent: { dark: 'red;}</style>' } }));
  assert.equal(definePwa({ ...app, accent: { dark: '#e8590c' } }).accent.dark, '#e8590c');
});

test('цвета рамки браузера — фоны тем Shmotka', () => {
  const { themes } = loadTokens();
  assert.deepEqual(THEME_COLORS, { dark: themes.dark.colors.bg.value, light: themes.light.colors.bg.value });
});

test('документ: акцент, тема до стилей, манифест, iOS и service worker; название экранируется', async () => {
  const page = String(await htmlDocument({ app, title: 'Раздел <x>', body: html`<p>тело</p>`, css: '/app.css?v=1', head: html`<link rel="preload" href="/a">` }));
  assert.match(page, /^<!doctype html>\n<html lang="ru" data-accent="inbox"/);
  assert.ok(page.includes('class="standalone:touch-pan-x standalone:touch-pan-y"'), 'жесты приложения — вариантом standalone:');
  assert.ok(page.includes('<title>Раздел &lt;x&gt; — Демо &lt;1&gt;</title>'));
  assert.ok(page.indexOf('demo-theme') < page.indexOf('rel="stylesheet"'));
  for (const part of ['rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials"', 'viewport-fit=cover', 'apple-mobile-web-app-capable',
    "navigator.serviceWorker.register('/sw.js')", '<link rel="preload" href="/a">', '<p>тело</p>']) assert.ok(page.includes(part), part);
  const own = String(await htmlDocument({ app: { ...app, accent: { dark: '#e8590c', light: '#b8440a' } }, title: 't', body: html``, css: '/a.css', serviceWorker: false }));
  assert.match(own, /<html lang="ru" style="--shm-accent:#e8590c;--shm-accent-light:#b8440a"/);
  assert.ok(!own.includes('serviceWorker'));
});

test('документ подключает заставку iOS для подходящего экрана', async () => {
  const page = String(await htmlDocument({
    app, title: 'Демо', body: html`<p>Демо</p>`, css: '/app.css',
    appleStartupImages: [{ href: '/splash/phone.png', media: '(device-width: 390px)' }],
  }));
  assert.ok(page.includes('<link rel="apple-touch-startup-image" href="/splash/phone.png" media="(device-width: 390px)">'));
});

test('манифест — из того же конфига', () => {
  const m = webManifest({ ...app, shortName: 'Д' });
  assert.deepEqual([m.name, m.short_name, m.display, m.id, m.start_url, m.scope], ['Демо <1>', 'Д', 'standalone', '/', '/', '/']);
  assert.deepEqual(m.icons, [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]);
});

test('в кеш нельзя положить страницу, ответ API, чужой адрес', () => {
  const sw = (url) => () => serviceWorker({ app, cacheKey: '1', statics: ['/app.css', url], css: '/app.css' });
  for (const url of ['/', '/wallets', '/health', '/api/data.json', '/sw.js', 'https://cdn.test/a.js', '//cdn.test/a.js', '/\\cdn.test/a.js']) {
    assert.throws(sw(url), /statics|статический|в кеш/, url);
  }
  assert.doesNotThrow(sw('/assets/client.js?v=1'));
  assert.throws(() => serviceWorker({ app, cacheKey: '1', statics: ['/a.js'], css: '/app.css' }), /css/);
});

/** Runs the worker source against a fake scope. */
function worker(options = {}) {
  const source = serviceWorker({ app, cacheKey: 'v2', statics: ['/app.css', '/icon-192.png'], css: '/app.css', purge: ['demo-pages'], push: true, ...options });
  const handlers = {}, stored = new Map(), deleted = [], shown = [], opened = [];
  const env = { online: true, redirected: false, windows: [] };
  const self = {
    addEventListener: (name, fn) => { handlers[name] = fn; },
    skipWaiting: async () => {},
    registration: { showNotification: async (title, o) => shown.push({ title, ...o }) },
    clients: { claim: async () => {}, matchAll: async () => env.windows, openWindow: async (url) => { opened.push(url); } },
  };
  const caches = {
    open: async () => ({ put: async (url, response) => stored.set(url, response), match: async (request) => stored.get(new URL(request.url).pathname) }),
    keys: async () => ['demo-static-v1', 'demo-static-v2', 'demo-pages', 'other-static-v1'],
    delete: async (key) => deleted.push(key),
  };
  const fetch = async () => {
    if (!env.online) throw new Error('offline');
    return { ok: true, redirected: env.redirected, network: true };
  };
  new Function('self', 'location', 'caches', 'fetch', 'Request', source)(self, new URL('https://app.test/sw.js'), caches, fetch,
    class { constructor(url) { this.url = url; } });
  const emit = async (name, event = {}) => {
    let waited;
    handlers[name]({ ...event, waitUntil: (p) => { waited = p; } });
    await waited;
  };
  const dispatch = (url, mode = 'cors', method = 'GET') => {
    let response;
    handlers.fetch({ request: { url: new URL(url, 'https://app.test').href, mode, method }, respondWith: (p) => { response = p; } });
    return response;
  };
  return Object.assign(env, { source, handlers, stored, deleted, shown, opened, emit, dispatch });
}

test('установка кладёт только список; страница входа вместо файла не принимается', async () => {
  const env = worker();
  await env.emit('install');
  assert.deepEqual([...env.stored.keys()], ['/app.css', '/icon-192.png']);
  const behindAccess = worker();
  behindAccess.redirected = true;
  await assert.rejects(behindAccess.emit('install'), /not cached/);
});

test('активация удаляет только свои старые кеши', async () => {
  const env = worker();
  await env.emit('activate');
  assert.deepEqual(env.deleted, ['demo-static-v1', 'demo-pages']);
});

test('страницы и API идут в сеть и не кешируются; без сети — «Нет связи» с темой', async () => {
  const env = worker();
  await env.emit('install');
  for (const url of ['/health', '/api/push/key', '/sw.js', '/data.json', '/app.css?v=old', 'https://other.test/app.css']) assert.equal(env.dispatch(url), undefined, url);
  assert.ok(await env.dispatch('/app.css'));
  assert.equal((await env.dispatch('/wallets', 'navigate')).network, true);
  assert.equal(env.stored.size, 2);
  env.online = false;
  const offline = await env.dispatch('/wallets', 'navigate');
  assert.equal(offline.status, 503);
  assert.equal(offline.headers.get('Cache-Control'), 'no-store');
  const text = await offline.text();
  for (const part of ['Нет связи', 'data-accent="inbox"', 'demo-theme', 'href="/app.css"', 'Демо &lt;1&gt;', 'standalone:touch-pan-x standalone:touch-pan-y']) assert.ok(text.includes(part), part);
  assert.match(await (await env.dispatch('/ops', 'navigate', 'POST')).text(), /проверьте результат перед повтором/);
});

test('пуш показывается с путём только этого сайта, мусор не роняет worker', async () => {
  const env = worker();
  const push = (data) => env.emit('push', { data: data === undefined ? null : { json: () => (typeof data === 'string' ? JSON.parse(data) : data) } });
  await push({ title: 'Тест', body: 'ok', url: '/notifications?x=1#a' });
  await push({ url: 'https://evil.test/steal' });
  await push({ url: '//evil.test/steal' });
  await push({ url: 'javascript:alert(1)' });
  await push('не JSON');
  await push(undefined);
  assert.deepEqual(env.shown.map((n) => n.data.url), ['/notifications?x=1#a', '/', '/', '/', '/', '/']);
  assert.deepEqual([env.shown[0].title, env.shown[0].body, env.shown[0].icon], ['Тест', 'ok', '/icon-192.png']);
  assert.equal(env.shown[1].title, 'Демо <1>');
});

test('нажатие: открытый экран — в фокус; открытое приложение переходит само; иначе новое окно только на свой сайт', async () => {
  const env = worker();
  const log = [];
  const win = (url) => ({ url, focus: async () => log.push(`focus ${url}`), postMessage: (m) => log.push(`post ${m.url}`) });
  const click = (url) => env.emit('notificationclick', { notification: { close: () => log.push('close'), data: { url } } });
  env.windows = [win('https://app.test/'), win('https://app.test/notifications')];
  await click('/notifications');
  assert.deepEqual(log.splice(0), ['close', 'focus https://app.test/notifications']);
  env.windows = [win('https://app.test/')];
  await click('/notifications');
  assert.deepEqual(log.splice(0), ['close', 'post /notifications', 'focus https://app.test/']);
  env.windows = [];
  await click('/notifications');
  await click('https://evil.test/x');
  assert.deepEqual(env.opened, ['https://app.test/notifications', 'https://app.test/']);
});

test('без push worker не слушает уведомления', () => {
  const env = worker({ push: false });
  assert.equal(env.handlers.push, undefined);
  assert.equal(env.handlers.notificationclick, undefined);
});

const shell = (props = {}) => renderToStaticMarkup(h(AppShell, { app, title: 'Главная', version: '1.2.3', current: '/', ...props }, h('p', null, 'экран')));

test('оболочка: закреплённая шапка, меню слева, темы, версия с WEB/PWA, плашка обновления', () => {
  const out = shell({ headerActions: h('a', { href: '/x' }, 'действие'), menuExtra: h('p', null, 'своё в меню') });
  assert.match(out, /<header class="navbar sticky top-0 /);
  assert.ok(out.includes('pb-1 pt-[calc(env(safe-area-inset-top)+var(--spacing))]'));
  for (const part of ['data-shm-pwa="" data-shm-pwa-manual="" data-version="1.2.3"', '<dialog id="app-menu" data-shm-menu="" class="modal modal-start"',
    'data-shm-menu-open="app-menu"', 'data-shm-pwa-check="" data-shm-pwa-compact=""', 'data-shm-pwa-update="" hidden=""', 'data-shm-pwa-apply',
    '>v1.2.3<', '<input type="radio" data-theme-choice=""', 'value="system"', 'value="dark"', 'своё в меню', 'действие', '<main id="shm-content" class="flex flex-col gap-5"><p>экран</p></main>']) {
    assert.ok(out.includes(part), part);
  }
  assert.match(out, /<a href="\/" data-menu-nav="home" class="[^"]*menu-active" aria-current="page">/);
  assert.match(out, /<a href="\/notifications" data-menu-nav="\/notifications" class="(?![^"]*menu-active)/);
  assert.equal(out.match(/data-shm-mode/g).length, 2);
  assert.ok(!out.includes('data-shm-dock'), 'dock — только когда задан');
  assert.ok(!out.includes('<progress'), 'без загрузки полосы нет');
});

test('хлебные крошки опциональны: родители — ссылки, текущая страница — заголовок', () => {
  assert.doesNotMatch(shell(), /Хлебные крошки/);
  const out = shell({ title: 'Shmotka UI', breadcrumbs: [{ href: '/ideas', label: 'Идеи' }] });
  assert.match(out, /aria-label="Хлебные крошки"/);
  assert.match(out, /<a href="\/ideas"[^>]*>Идеи<\/a>/);
  assert.match(out, /aria-current="page"><h1[^>]*>Shmotka UI<\/h1>/);
});

test('оболочка: свой список меню, dock и подсветка раздела, который ещё открывается', () => {
  const dock = [{ id: 'home', href: '/', label: 'Главная', icon: House }, { id: 'bell', href: '/notifications', label: 'Уведомления', icon: Bell }];
  const out = shell({ menu: [], dock, pending: '/notifications', loading: { active: true, done: 0 } });
  assert.ok(!out.includes('data-menu-nav'));
  assert.match(out, /<nav data-shm-dock="" class="dock dock-sm /);
  assert.match(out, /<a href="\/" data-tab="home" aria-current="page" class="">/);
  assert.match(out, /<a href="\/notifications" data-tab="bell" class="dock-active text-primary">/);
  assert.match(out, /<progress max="100" aria-label="Загрузка"/);
  assert.ok(!shell({ app: { ...app, dock }, dock: false }).includes('data-shm-dock'));
});

test('метка режима переключается чистым CSS', () => {
  const out = renderToStaticMarkup(h(ModeMark));
  assert.match(out, /standalone:hidden[\s\S]*>WEB<[\s\S]*hidden items-center standalone:inline-flex/);
});

const OFF = { phase: 'off', since: 0, id: 0 };
const play = (...steps) => steps.reduce((run, [active, done]) => nextRun(run, active, done), OFF);

test('лоадер: до конца только после успеха; новая загрузка — новая полоса', () => {
  assert.equal(play([false, 0], [false, 1]), OFF);
  assert.equal(play([true, 0], [false, 1]).phase, 'finishing');
  assert.equal(play([true, 0], [true, 1], [false, 1]).phase, 'finishing');
  assert.equal(play([true, 0], [false, 0]).phase, 'off');
  assert.equal(play([true, 3], [false, 3]).phase, 'off');
  const finishing = play([true, 0], [false, 1]);
  const again = nextRun(finishing, true, 1);
  assert.deepEqual([again.phase, again.id], ['loading', finishing.id + 1]);
  assert.equal(nextRun(again, false, 1).phase, 'off');
});

test('по умолчанию верхний индикатор — полоса прогресса', () => {
  const render = (active) => renderToStaticMarkup(h(TopLoader, { active, done: 0, label: 'Открывается раздел' }));
  assert.equal(render(false), '');
  const markup = render(true);
  assert.match(markup, /<progress max="100" aria-label="Открывается раздел"/);
  assert.match(markup, /class="progress progress-primary/);
  assert.doesNotMatch(markup, /shm-pwa-laser/);
});

test('лазер остаётся по variant: laser, счётчик ему не нужен', () => {
  const render = (active) => renderToStaticMarkup(h(TopLoader, { active, variant: 'laser', label: 'Открывается раздел' }));
  assert.equal(render(false), '');
  const markup = render(true);
  assert.match(markup, /role="progressbar"/);
  assert.match(markup, /shm-pwa-laser/);
  assert.match(markup, /aria-label="Открывается раздел"/);
  assert.doesNotMatch(markup, /\bvalue=/);
});
