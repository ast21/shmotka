/**
 * Плавные переходы без библиотек: браузерный View Transitions API.
 * Где его нет, включено «уменьшить движение» или код выполняется на сервере — `change` просто выполняется сразу.
 *
 * Работает с любым фреймворком. Если обновление экрана асинхронное (React, кэш запросов), после `change`
 * ждём два кадра. Для React можно передать `flushSync` вторым аргументом — тогда экран обновится синхронно.
 */

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Поддерживает ли браузер плавные переходы и разрешено ли движение. */
export function canAnimate() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function' && !reduced();
}

/**
 * Выполняет `change` внутри перехода: элементы с одинаковым `named()` плавно переезжают, остальные — проявляются.
 * Возвращает промис, который завершается, когда `change` выполнен.
 */
export function animate(change, run = (fn) => fn()) {
  if (!canAnimate()) {
    change();
    return Promise.resolve();
  }
  let applied;
  const done = new Promise((resolve) => { applied = resolve; });
  const transition = document.startViewTransition(() => new Promise((resolve) => {
    run(change);
    requestAnimationFrame(() => requestAnimationFrame(() => { resolve(); applied(); }));
  }));
  // Новый переход отменяет прежний: это не ошибка, состояние уже обновлено.
  for (const promise of [transition.ready, transition.finished, transition.updateCallbackDone]) promise?.catch(() => {});
  return done;
}

/** Имя общего перехода для элемента: `<li style={named('habit-3')}>`. Имя уникально на странице. */
export function named(name) {
  return { viewTransitionName: name };
}
