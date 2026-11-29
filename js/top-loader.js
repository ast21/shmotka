/**
 * Bind the indeterminate progress element for this page.
 * Pass an async function to run() so the bar is displayed before work starts.
 */
export function createTopLoader(progress) {
  let pending = 0;
  progress.hidden = true;

  return {
    async run(task) {
      pending++;
      progress.hidden = false;
      try {
        return await task();
      } finally {
        pending--;
        progress.hidden = pending === 0;
      }
    },
  };
}
