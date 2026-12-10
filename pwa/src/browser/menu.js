// Shmotka × меню: правый drawer, который открывается кнопкой-бургером (examples/snippets/pwa/15-pwa-menu.html, 16-menu-long.html).
// Разметка — обычный <dialog class="modal modal-end" data-shm-menu>, этот файл только оживляет её по data-атрибутам.
// Сайт отдаёт его как /menu.js (npx shmotka-menu public/menu.js) и подключает:
//
//   <script type="module" src="/menu.js"></script>
//
// или, если у проекта есть сборка, импортирует: import 'shmotka/menu' (или connectMenu() сам).
//
// Что делает:
//   • кнопка с data-shm-menu-open="id" открывает <dialog id="id" data-shm-menu> через showModal(): страница под ним
//     недоступна, Tab ходит по кругу внутри, Escape закрывает — это даёт сам браузер;
//   • закрывает: × и подложка (формы method="dialog" в разметке), Escape, нажатие на ссылку внутри меню
//     (кроме data-shm-menu-keep, новой вкладки и клика с Ctrl/⌘/Shift/Alt);
//   • фокус после закрытия возвращается на кнопку, которая открыла меню (это делает браузер; для клавиатуры
//     модуль подстраховывает, а после касания сам ничего не фокусирует — никакой внезапной обводки);
//   • при открытии длинного меню прокручивает список к текущему пункту ([aria-current], [aria-checked="true"]).
// data-shm-menu-swipe включает свайп вправо рядом с левым краем и влево внутри панели. Самый край остаётся системе.
//
// Убрать из проекта: разметку с data-shm-menu*, <script src="/menu.js">, файл public/menu.js и шаг shmotka-menu в сборке.

const connected = new WeakMap();

/**
 * @param {object} [options]
 * @param {Document} [options.document]
 * @returns {{ open(id: string, opener?: Element | null): boolean, close(id?: string): void, stop(): void } | null}
 */
export function connectMenu(options = {}) {
  const { document: doc = globalThis.document } = options;
  if (!doc?.addEventListener) return null;
  if (connected.has(doc)) return connected.get(doc);

  /** @type {Map<Element, Element>} dialog -> button to focus again, only when it was used from the keyboard */
  const openers = new Map();

  const find = (id) => {
    const el = id ? doc.getElementById(id) : doc.querySelector('[data-shm-menu][open]');
    return el?.hasAttribute?.('data-shm-menu') ? el : null;
  };

  function showCurrent(menu) {
    const body = menu.querySelector('[data-shm-menu-body]');
    const current = menu.querySelector('[aria-current]:not([aria-current="false"]), [aria-checked="true"]');
    if (!body || !current) return;
    const box = body.getBoundingClientRect?.();
    const row = current.getBoundingClientRect?.();
    if (!box || !row) return;
    // Only the list scrolls (never the page): bring the current row into the middle if it is out of sight.
    if (row.top < box.top || row.bottom > box.bottom) body.scrollTop += row.top - box.top - (box.height - row.height) / 2;
  }

  function open(id, opener = null) {
    const menu = find(id);
    if (!menu || menu.open) return false;
    if (typeof menu.showModal !== 'function') return false;
    if (opener) openers.set(menu, opener);
    else openers.delete(menu);
    menu.showModal();
    for (const button of doc.querySelectorAll(`[data-shm-menu-open="${id}"]`)) button.setAttribute('aria-expanded', 'true');
    showCurrent(menu);
    return true;
  }

  function close(id) {
    const menu = find(id);
    if (menu?.open) menu.close();
  }

  // <dialog> fires `close` for every way it was closed (Escape, ×, backdrop, close()): one place to put the focus back.
  function onClose(event) {
    const menu = event.target;
    if (!menu?.hasAttribute?.('data-shm-menu')) return;
    for (const button of doc.querySelectorAll(`[data-shm-menu-open="${menu.id}"]`)) button.setAttribute('aria-expanded', 'false');
    const opener = openers.get(menu);
    openers.delete(menu);
    // The browser restores focus by itself. This covers a keyboard user where it did not; after a tap or a mouse
    // click nothing is focused by script, so no focus ring appears out of nowhere (iOS, installed apps).
    // And if the project has already moved focus elsewhere, leave it there.
    const active = doc.activeElement;
    const lost = !active || active === doc.body || menu.contains?.(active);
    if (lost && opener?.isConnected && typeof opener.focus === 'function') opener.focus();
  }

  function onClick(event) {
    const target = event.target;
    const opener = target?.closest?.('[data-shm-menu-open]');
    if (opener) {
      // detail is the click count: 0 means Enter or Space.
      open(opener.getAttribute('data-shm-menu-open'), event.detail > 0 ? null : opener);
      return;
    }
    const control = target?.closest?.('[data-shm-menu-close]');
    if (control) {
      close(control.closest('[data-shm-menu]')?.id);
      return;
    }
    const link = target?.closest?.('[data-shm-menu] a[href]');
    if (!link || link.hasAttribute('data-shm-menu-keep') || link.target === '_blank' || link.hasAttribute('download')) return;
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The click goes on (a project's router may handle it); the menu just stops covering the new screen.
    close(link.closest('[data-shm-menu]').id);
  }

  /** @type {{ id: number, x: number, y: number, menu: string, closing: boolean } | null} */
  let swipe = null;
  const cancelSwipe = () => { swipe = null; };

  /** @param {TouchEvent} event */
  function startSwipe(event) {
    cancelSwipe();
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    const target = /** @type {Element | null} */ (event.target);
    if (!target?.closest || target.closest('input, textarea, select, [contenteditable], [data-shm-no-menu-swipe]')) return;
    const menu = target.closest('[data-shm-menu-swipe]')?.getAttribute('data-shm-menu-swipe');
    if (!menu) return;

    const active = doc.querySelector('dialog[open]');
    const closing = Boolean(active);
    if (closing) {
      if (active !== find(menu) || target.closest('.modal-box')?.closest('dialog') !== active) return;
    } else {
      // Leave the first 24 CSS pixels for system navigation.
      if (touch.clientX < 24 || touch.clientX > 56 || target.closest('a, button')) return;
    }
    swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY, menu, closing };
  }

  /** @param {TouchEvent} event */
  function endSwipe(event) {
    const start = swipe;
    cancelSwipe();
    if (!start || event.touches.length) return;
    const end = Array.from(event.changedTouches).find((touch) => touch.identifier === start.id);
    if (!end) return;
    const dx = (end.clientX - start.x) * (start.closing ? -1 : 1);
    const dy = Math.abs(end.clientY - start.y);
    if (dx < 64 || dx < 2 * dy) return;
    const active = doc.querySelector('dialog[open]');
    if (start.closing && active === find(start.menu)) close(start.menu);
    else if (!start.closing && !active) open(start.menu);
  }

  doc.addEventListener('touchstart', startSwipe, { passive: true });
  doc.addEventListener('touchend', endSwipe, { passive: true });
  doc.addEventListener('touchcancel', cancelSwipe, { passive: true });
  doc.addEventListener('click', onClick);
  // `close` does not bubble: listen in the capture phase.
  doc.addEventListener('close', onClose, true);

  const api = {
    open,
    close,
    stop() {
      cancelSwipe();
      doc.removeEventListener('touchstart', startSwipe);
      doc.removeEventListener('touchend', endSwipe);
      doc.removeEventListener('touchcancel', cancelSwipe);
      doc.removeEventListener('click', onClick);
      doc.removeEventListener('close', onClose, true);
      connected.delete(doc);
    },
  };
  connected.set(doc, api);
  return api;
}

// Loaded by <script type="module" src="/menu.js">: start by itself.
if (globalThis.document?.addEventListener) connectMenu();
