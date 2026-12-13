import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { TopLoader } from '../pwa/dist/react/index.js';

test('лазер показывает быстрый переход, не исчезает от animationiteration и переживает повторный запуск', async () => {
  const oldWindow = globalThis.window;
  const oldAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  const timers = new Map();
  let id = 0;
  let reduced = false;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = {
    matchMedia: () => ({ matches: reduced }),
    setTimeout: (callback, ms) => { timers.set(++id, { callback, ms }); return id; },
    clearTimeout: (key) => timers.delete(key),
  };
  let root;
  const update = async (active, started) => act(() => root.update(React.createElement(TopLoader, { active, started })));
  const visible = () => root.root.findAllByProps({ role: 'progressbar' }).length;
  try {
    await act(() => { root = create(React.createElement(TopLoader, { active: false, started: 0 })); });
    assert.equal(visible(), 0);
    // Start and finish batched before React renders; only the start counter changed.
    await update(false, 1);
    assert.equal(visible(), 1);
    assert.equal([...timers.values()][0].ms, 1450);
    await act(() => root.root.findByProps({ 'aria-hidden': 'true' }).props.onAnimationIteration());
    assert.equal(visible(), 1);
    const stale = [...timers.values()][0].callback;
    await update(true, 2);
    await act(() => stale());
    assert.equal(visible(), 1);
    await update(false, 2); // failure also clears the indicator
    await act(() => [...timers.values()][0].callback());
    assert.equal(visible(), 0);
    reduced = true;
    await update(false, 3);
    assert.equal(visible(), 1);
    assert.equal([...timers.values()].at(-1).ms, 200);
    await act(() => [...timers.values()].at(-1).callback());
    assert.equal(visible(), 0);
  } finally {
    if (root) await act(() => root.unmount());
    globalThis.window = oldWindow;
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldAct;
  }
});
