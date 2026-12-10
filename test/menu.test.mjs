import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { connectMenu } from '../pwa/src/browser/menu.js';
import { ROOT } from '../scripts/lib/tokens.mjs';
import { readSnippets } from '../showcase/build.mjs';

// A tiny DOM: one drawer, its burger and a link inside.
function fakeEnv({ body: bodyRect, current: currentRect } = {}) {
  const handlers = {};
  const attrs = (initial) => {
    const map = new Map(Object.entries(initial));
    return {
      hasAttribute: (k) => map.has(k),
      getAttribute: (k) => map.get(k) ?? null,
      setAttribute: (k, v) => map.set(k, v),
    };
  };
  const burger = { ...attrs({ 'data-shm-menu-open': 'm', 'aria-expanded': 'false' }), isConnected: true, focused: 0, focus() { this.focused++; } };
  burger.closest = (s) => (s === '[data-shm-menu-open]' ? burger : null);
  const list = { scrollTop: 0, getBoundingClientRect: () => bodyRect };
  const row = currentRect && { getBoundingClientRect: () => currentRect };
  const menu = {
    ...attrs({ 'data-shm-menu': '' }), id: 'm', open: false, modal: 0,
    showModal() { this.open = true; this.modal++; },
    close() { this.open = false; handlers.close({ target: this }); },
    querySelector: (s) => (s === '[data-shm-menu-body]' ? (bodyRect ? list : null) : row ?? null),
  };
  const doc = {
    getElementById: (id) => (id === 'm' ? menu : null),
    querySelector: () => (menu.open ? menu : null),
    querySelectorAll: () => [burger],
    addEventListener: (type, fn) => { handlers[type] = fn; },
    removeEventListener: (type) => { delete handlers[type]; },
  };
  const link = (extra = {}, attributes = {}) => {
    const a = { ...attrs(attributes), target: '', ...extra };
    a.closest = (s) => (s === '[data-shm-menu] a[href]' ? a : s === '[data-shm-menu]' ? menu : null);
    return a;
  };
  const click = (target, extra = {}) => handlers.click({ target, button: 0, ...extra });
  return { doc, menu, burger, list, link, click, handlers };
}

test('бургер открывает меню модально; закрытие возвращает фокус и aria-expanded', () => {
  const env = fakeEnv();
  const api = connectMenu({ document: env.doc });
  env.click(env.burger);
  assert.equal(env.menu.open, true);
  assert.equal(env.menu.modal, 1, 'showModal: фон недоступен, Escape и Tab — браузера');
  assert.equal(env.burger.getAttribute('aria-expanded'), 'true');
  env.menu.close(); // Escape, ×, подложка — всё это событие close
  assert.equal(env.burger.getAttribute('aria-expanded'), 'false');
  assert.equal(env.burger.focused, 1);
  api.stop();
  assert.deepEqual(env.handlers, {});
});

test('повторное подключение не навешивает обработчики дважды', () => {
  const env = fakeEnv();
  const first = connectMenu({ document: env.doc });
  assert.equal(connectMenu({ document: env.doc }), first);
  first.stop();
});

test('ссылка в меню закрывает его; новая вкладка, модификаторы и data-shm-menu-keep — нет', () => {
  const env = fakeEnv();
  const api = connectMenu({ document: env.doc });
  const stays = [
    [env.link({ target: '_blank' }), {}],
    [env.link({}, { 'data-shm-menu-keep': '' }), {}],
    [env.link({}, { download: '' }), {}],
    [env.link(), { metaKey: true }],
    [env.link(), { button: 1 }],
  ];
  for (const [link, event] of stays) {
    env.click(env.burger);
    env.click(link, event);
    assert.equal(env.menu.open, true);
    env.menu.close();
  }
  env.click(env.burger);
  env.click(env.link());
  assert.equal(env.menu.open, false);
  api.stop();
});

test('свайп открывает меню только из заданной зоны и при движении вправо', () => {
  const { doc, menu, handlers } = fakeEnv();
  const api = connectMenu({ document: doc });
  const target = { closest: (selector) => selector === '[data-shm-menu-swipe]'
    ? { getAttribute: () => 'm' } : null };
  function gesture(x, dx, dy, startTarget = target, cancel = false) {
    handlers.touchstart({ target: startTarget, touches: [{ identifier: 1, clientX: x, clientY: 100 }] });
    if (cancel) handlers.touchcancel();
    handlers.touchend({ touches: [], changedTouches: [{ identifier: 1, clientX: x + dx, clientY: 100 + dy }] });
  }

  gesture(10, 100, 0); // system back zone
  gesture(70, 100, 0); // outside the strip
  gesture(38, -90, 0);
  gesture(38, 70, 80);
  gesture(38, 10, 0);
  gesture(38, 90, 0, { closest: () => null });
  gesture(38, 90, 0, { closest: () => target }); // opted out or interactive
  gesture(38, 90, 0, target, true);
  assert.equal(menu.modal, 0);

  gesture(38, 90, 20);
  assert.equal(menu.modal, 1);
  gesture(38, 90, 20);
  assert.equal(menu.modal, 1);
  const panelTarget = {
    closest: (selector) => selector === '.modal-box' ? { closest: () => menu }
      : selector === '[data-shm-menu-swipe]' ? { getAttribute: () => 'm' } : null,
  };
  gesture(150, -90, 90, panelTarget);
  gesture(150, -90, 0, target); // backdrop is not the panel
  assert.equal(menu.open, true);
  gesture(150, -90, 20, panelTarget);
  assert.equal(menu.open, false);
  assert.equal(menu.modal, 1);
  api.stop();
  assert.deepEqual(handlers, {});
});

test('длинное меню прокручивает свой список к текущему пункту, а видимый пункт не трогает', () => {
  const far = fakeEnv({ body: { top: 100, bottom: 500, height: 400 }, current: { top: 900, bottom: 948, height: 48 } });
  const a = connectMenu({ document: far.doc });
  far.click(far.burger);
  assert.equal(far.list.scrollTop, 900 - 100 - (400 - 48) / 2);
  a.stop();
  const near = fakeEnv({ body: { top: 100, bottom: 500, height: 400 }, current: { top: 150, bottom: 198, height: 48 } });
  const b = connectMenu({ document: near.doc });
  near.click(near.burger);
  assert.equal(near.list.scrollTop, 0);
  b.stop();
});

const menus = readSnippets().filter((s) => s.code.includes('data-shm-menu '));

test('фрагменты меню: левая панель с названием, ×, подложкой, своей прокруткой и safe area', () => {
  assert.deepEqual(menus.map((s) => s.id).sort(), ['menu-long', 'pwa-menu']);
  for (const { code, file } of menus) {
    assert.match(code, /<dialog id="app-menu" data-shm-menu aria-labelledby="app-menu-title" class="modal modal-start">/, file);
    assert.match(code, /data-shm-menu-open="app-menu" aria-haspopup="dialog" aria-controls="app-menu" aria-expanded="false"/, file);
    assert.match(code, /<h2 id="app-menu-title"/, file);
    assert.equal(code.match(/aria-label="Закрыть меню"/g).length, 2, `${file}: × и подложка`);
    assert.match(code, /class="modal-box [^"]*outline-none" tabindex="-1" autofocus>/, `${file}: фокус на панели, а не обводка на ×`);
    assert.match(code, /class="modal-backdrop"/, file);
    assert.match(code, /data-shm-menu-body class="[^"]*overflow-y-auto[^"]*overscroll-contain/, file);
    for (const inset of ['top', 'left', 'bottom']) assert.ok(code.includes(`env(safe-area-inset-${inset})`), `${file}: safe area ${inset}`);
    assert.match(code, /aria-current="page"/, `${file}: текущий пункт`);
    assert.match(code, /data-shm-menu-swipe="app-menu"/, file);
    assert.doesNotMatch(code, /touch-(none|action)|ontouch/, `${file}: системные жесты не перехватываются`);
  }
});

test('длинный пример — группы и больше двадцати пунктов', () => {
  const { code } = menus.find((s) => s.id === 'menu-long');
  assert.ok(code.match(/<nav aria-labelledby=/g).length >= 4);
  assert.ok(code.match(/<li><a /g).length > 20);
});

test('метка режима: WEB во вкладке и логотип PWA в приложении везде, где она помечает режим', () => {
  for (const { code, file } of readSnippets().filter((s) => s.code.includes('viewBox="0 0 1952 735"'))) {
    // The static specimens of 17-pwa-mode are the only logos that do not follow the mode.
    const live = code.match(/<span data-shm-mode /g)?.length ?? 0;
    assert.ok(live > 0, `${file}: логотип только внутри метки режима`);
    assert.equal(code.match(/standalone:hidden/g).length, live, `${file}: WEB скрыт в приложении`);
    assert.equal(code.match(/hidden items-center standalone:inline-flex/g).length, live, `${file}: PWA виден только в приложении`);
    const plate = /data-shm-pwa-(update|apply)/.test(code);
    if (plate) assert.match(code, /data-shm-mode class="[^"]*text-primary-text[\s\S]*?Вышла версия/, `${file}: метка в плашке обновления`);
  }
});

test('shmotka-menu копирует скрипт, --check замечает чужую копию', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shmotka-menu-'));
  const bin = join(ROOT, 'pwa', 'cli', 'shmotka-menu.mjs');
  const run = (...args) => spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: 'utf8' });
  try {
    assert.equal(run('public/menu.js', '--check').status, 1);
    assert.equal(run('public/menu.js').status, 0);
    assert.equal(run('public/menu.js', '--check').status, 0);
    assert.equal(readFileSync(join(dir, 'public', 'menu.js'), 'utf8'), readFileSync(join(ROOT, 'pwa', 'src', 'browser', 'menu.js'), 'utf8'));
    writeFileSync(join(dir, 'public', 'menu.js'), 'old');
    assert.equal(run('public/menu.js', '--check').status, 1);
    assert.equal(run().status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('после касания или клика мышью скрипт ничего не фокусирует (без внезапной обводки на iOS)', () => {
  const env = fakeEnv();
  const api = connectMenu({ document: env.doc });
  env.click(env.burger, { detail: 1 });
  env.menu.close();
  assert.equal(env.burger.focused, 0);
  assert.equal(env.burger.getAttribute('aria-expanded'), 'false');
  api.stop();
});

test('фокус, уже переведённый проектом на новый экран, не отбирается', () => {
  const env = fakeEnv();
  const api = connectMenu({ document: env.doc });
  env.click(env.burger);
  env.doc.activeElement = { tagName: 'H1' };
  env.menu.close();
  assert.equal(env.burger.focused, 0);
  assert.equal(env.burger.getAttribute('aria-expanded'), 'false');
  api.stop();
});
