// The theme script of <head> run against a tiny DOM: <html>, the two theme-color metas and the three radios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { THEME_COLORS, themeScript, themeKey } from '../pwa/dist/theme.js';

const KEY = themeKey('demo');

function page(stored, { broken = false } = {}) {
  const store = new Map(stored === undefined ? [] : [[KEY, stored]]);
  const element = (initial) => {
    const attrs = new Map(Object.entries(initial));
    return {
      getAttribute: (k) => attrs.get(k) ?? null, setAttribute: (k, v) => void attrs.set(k, v),
      removeAttribute: (k) => void attrs.delete(k), hasAttribute: (k) => attrs.has(k),
    };
  };
  const root = element({});
  const metas = [element({ content: THEME_COLORS.dark }), element({ content: THEME_COLORS.light })];
  const radios = ['system', 'light', 'dark'].map((value) => Object.assign(element({ 'data-theme-choice': '' }), { value, checked: value === 'system' }));
  const handlers = {};
  const document = {
    documentElement: root,
    querySelectorAll: (selector) => (selector.startsWith('meta') ? metas : radios),
    addEventListener: (type, fn) => { handlers[type] = fn; },
  };
  const blocked = () => { throw new Error('storage is blocked'); };
  const localStorage = broken ? { getItem: blocked, setItem: blocked, removeItem: blocked } : {
    getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k),
  };
  runInNewContext(themeScript(KEY), { document, localStorage, addEventListener: (type, fn) => { handlers[type] = fn; } });
  return {
    store, handlers, radios,
    theme: () => root.getAttribute('data-theme'),
    colors: () => metas.map((m) => m.getAttribute('content')),
    checked: () => radios.filter((r) => r.checked).map((r) => r.value).join(),
    choose(value) {
      for (const r of radios) r.checked = r.value === value;
      handlers.change({ target: radios.find((r) => r.value === value) });
    },
  };
}

test('по умолчанию системная тема; сохранённая — на месте до отрисовки', () => {
  assert.equal(page().theme(), null);
  assert.equal(page('nonsense').theme(), null);
  const dark = page('dark');
  assert.equal(dark.theme(), 'shmotka-dark');
  assert.deepEqual(dark.colors(), [THEME_COLORS.dark, THEME_COLORS.dark]);
});

test('переключатель применяет и запоминает; «Системная» забывает; другая вкладка и запрет хранилища', () => {
  const p = page();
  p.choose('light');
  assert.deepEqual([p.theme(), p.store.get(KEY)], ['shmotka-light', 'light']);
  p.choose('system');
  assert.deepEqual([p.theme(), p.store.has(KEY)], [null, false]);
  assert.deepEqual(p.colors(), [THEME_COLORS.dark, THEME_COLORS.light]);
  p.store.set(KEY, 'dark');
  p.handlers.storage({ key: KEY });
  assert.equal(p.theme(), 'shmotka-dark');
  const blocked = page(undefined, { broken: true });
  blocked.choose('light');
  assert.equal(blocked.theme(), 'shmotka-light');
});

test('переключатель, нарисованный позже (React), отмечает текущий выбор', () => {
  const p = page('light');
  for (const r of p.radios) r.checked = r.value === 'system';
  p.handlers['shmotka:theme-sync']();
  assert.equal(p.checked(), 'light');
  assert.ok(!themeScript('</script>').includes('</'), 'ключ не закрывает тег');
});
