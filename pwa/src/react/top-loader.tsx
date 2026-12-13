import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type Run = { phase: 'off' | 'loading' | 'finishing'; since: number; id: number };

/** What the line does next. `done` counts successful loads: without a new one, the end of a load is not a success. */
export function nextRun(run: Run, active: boolean, done: number): Run {
  if (active) return run.phase === 'loading' ? run : { phase: 'loading', since: done, id: run.id + 1 };
  if (run.phase !== 'loading') return run;
  return { ...run, phase: done === run.since ? 'off' : 'finishing' };
}

export type TopLoaderProps = {
  active: boolean;
  /** Increment synchronously for each load start to retain starts batched before a render. */
  started?: number;
  label?: string;
} & ({
  variant?: 'laser';
  /** Accepted for callers that still pass the old completion counter. */
  done?: number;
} | {
  variant: 'progress';
  /** Count of successful loads. Raise it when one ends well. */
  done: number;
});

export function TopLoader(props: TopLoaderProps) {
  return props.variant === 'progress'
    ? <ProgressLoader {...props} />
    : <LaserLoader active={props.active} started={props.started} label={props.label} />;
}

const LASER_PASS_MS = 700;

function LaserLoader({ active, started, label = 'Загрузка' }: Pick<TopLoaderProps, 'active' | 'started' | 'label'>) {
  const [run, setRun] = useState({ visible: active, started, id: 0 });
  const name = useRef(label);
  const finishAfter = useRef(Infinity);
  const newStart = started !== undefined && run.started !== undefined && started !== run.started;
  if (active || newStart) name.current = label;
  if (newStart || (active && !run.visible) || run.started !== started) {
    setRun({ visible: active || newStart || run.visible, started, id: run.id + (newStart || (active && !run.visible) ? 1 : 0) });
  }

  useEffect(() => {
    if (active || !run.visible) return;
    // Give a fast transition a complete, visible pass. Never delay the new screen.
    // Reduced motion gets a stationary indicator for a short, perceptible interval.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    finishAfter.current = Date.now() + LASER_PASS_MS;
    const duration = reduced ? 200 : LASER_PASS_MS * 2 + 50;
    const timeout = window.setTimeout(() => setRun((current) =>
      current.id === run.id ? { ...current, visible: false } : current), duration);
    return () => window.clearTimeout(timeout);
  }, [active, run.visible, run.id]);

  if (!run.visible && !active && !newStart) return null;
  return <div role="progressbar" aria-label={name.current}
    className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-10 h-0.5 overflow-hidden print:hidden">
    <div aria-hidden="true" className="shm-pwa-laser h-full bg-primary"
      style={{ animationDuration: `${LASER_PASS_MS}ms` }}
      onAnimationIteration={() => {
        if (!active && Date.now() >= finishAfter.current) setRun((current) => ({ ...current, visible: false }));
      }} />
  </div>;
}

/** The line at the top: creeps towards 90% while something loads, runs to the right edge only after a success.
 *  daisyUI moves the value with a .3s transition and switches it off for prefers-reduced-motion. */
function ProgressLoader({ active, done, label = 'Загрузка' }: Extract<TopLoaderProps, { variant: 'progress' }>) {
  const bar = useRef<HTMLProgressElement>(null);
  const name = useRef(label);
  if (active) name.current = label;
  const [run, setRun] = useState<Run>({ phase: 'off', since: done, id: 0 });
  const next = nextRun(run, active, done);
  if (next !== run) setRun(next);

  useLayoutEffect(() => {
    const line = bar.current;
    if (!line || run.phase === 'off') return;
    if (run.phase === 'finishing') {
      line.value = 100;
      const timer = window.setTimeout(() => setRun((current) => ({ ...current, phase: 'off' })), 400);
      return () => window.clearTimeout(timer);
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    line.value = still ? 60 : 10;
    if (still) return;
    const timer = window.setInterval(() => { line.value += (90 - line.value) * 0.12; }, 300);
    return () => window.clearInterval(timer);
  }, [run.phase, run.id]);

  if (next.phase === 'off') return null;
  // A new load gets a new element: it starts from the left instead of running back from the right edge.
  return <progress key={next.id} ref={bar} max={100} aria-label={name.current} aria-valuetext={name.current}
    className="progress progress-primary fixed inset-x-0 top-[env(safe-area-inset-top)] z-10 h-0.5 w-full rounded-none" />;
}
