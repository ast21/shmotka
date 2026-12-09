// Theme: «Системная» (no data-theme — Shmotka follows the OS), «Светлая» or «Тёмная» (data-theme on <html>).
// The choice stays on this device only. The script stands in <head> before the styles and runs at once,
// so a chosen theme is there from the first paint. It also serves the switch in the menu.

/** Backgrounds of the Shmotka themes: browser frames are painted with them (meta theme-color, manifest). */
export const THEME_COLORS = { dark: '#0d0f14', light: '#f6f7fa' } as const;

export const themeKey = (id: string) => `${id}-theme`;

/** A plain script, not a module: it must run before the first paint, not after the page is parsed. */
export const themeScript = (key: string) => `(function () {
  var KEY = ${JSON.stringify(key).replaceAll('<', '\\u003c')};
  var COLORS = ${JSON.stringify(THEME_COLORS)};
  var root = document.documentElement;
  var choice = 'system';
  function valid(value) { return value === 'light' || value === 'dark' ? value : 'system'; }
  function apply() {
    if (choice === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', 'shmotka-' + choice);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      var meta = metas[i];
      if (!meta.getAttribute('data-system')) meta.setAttribute('data-system', meta.getAttribute('content'));
      meta.setAttribute('content', choice === 'system' ? meta.getAttribute('data-system') : COLORS[choice]);
    }
    var radios = document.querySelectorAll('input[data-theme-choice]');
    for (var j = 0; j < radios.length; j++) radios[j].checked = radios[j].value === choice;
  }
  function stored() { try { return valid(localStorage.getItem(KEY)); } catch (e) { return choice; } }
  choice = stored();
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('change', function (event) {
    var input = event.target;
    if (!input || !input.hasAttribute || !input.hasAttribute('data-theme-choice')) return;
    choice = valid(input.value);
    try {
      if (choice === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch (e) {}
    apply();
  });
  // A switch drawn later (React) asks for the current choice to be marked.
  addEventListener('shmotka:theme-sync', apply);
  addEventListener('storage', function (event) {
    if (event.key !== KEY && event.key !== null) return;
    choice = stored();
    apply();
  });
})();`;
