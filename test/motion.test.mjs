import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { animate, canAnimate, named } from 'shmotka/motion';

const saved = { document: globalThis.document, matchMedia: globalThis.matchMedia, raf: globalThis.requestAnimationFrame };
afterEach(() => {
  for (const [key, value] of [['document', saved.document], ['matchMedia', saved.matchMedia], ['requestAnimationFrame', saved.raf]]) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  }
});

test('без поддержки браузера изменение выполняется сразу', async () => {
  let calls = 0;
  assert.equal(canAnimate(), false);
  await animate(() => { calls++; });
  assert.equal(calls, 1);
});

test('при «уменьшить движение» перехода нет', async () => {
  let started = false;
  globalThis.document = { startViewTransition: () => { started = true; } };
  globalThis.matchMedia = () => ({ matches: true });
  let calls = 0;
  await animate(() => { calls++; });
  assert.deepEqual([calls, started], [1, false]);
});

test('изменение выполняется внутри перехода, прерванный переход не даёт необработанной ошибки', async () => {
  const log = [];
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.requestAnimationFrame = (fn) => setImmediate(fn);
  globalThis.document = {
    startViewTransition(update) {
      log.push('start');
      const finished = update().then(() => { log.push('updated'); });
      const aborted = Promise.reject(new DOMException('skipped', 'AbortError'));
      return { ready: aborted, finished, updateCallbackDone: finished };
    },
  };
  const rejections = [];
  const onRejection = (reason) => rejections.push(reason);
  process.on('unhandledRejection', onRejection);
  await animate(() => log.push('change'), (fn) => { log.push('run'); fn(); });
  await new Promise((resolve) => setImmediate(resolve));
  process.off('unhandledRejection', onRejection);
  assert.deepEqual(log, ['start', 'run', 'change', 'updated']);
  assert.deepEqual(rejections, []);
});

test('named даёт имя общего перехода', () => {
  assert.deepEqual(named('habit-3'), { viewTransitionName: 'habit-3' });
});
