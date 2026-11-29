import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTopLoader } from 'shmotka/top-loader';

test('верхний индикатор скрывается после последнего запроса, даже если тот завершился ошибкой', async () => {
  const progress = { hidden: false };
  const loader = createTopLoader(progress);
  assert.equal(progress.hidden, true);
  let finish;
  const first = loader.run(() => {
    assert.equal(progress.hidden, false);
    return new Promise((resolve) => { finish = resolve; });
  });
  const failure = new Error('network');
  await assert.rejects(loader.run(async () => { throw failure; }), failure);
  assert.equal(progress.hidden, false);
  finish('done');
  assert.equal(await first, 'done');
  assert.equal(progress.hidden, true);
});
