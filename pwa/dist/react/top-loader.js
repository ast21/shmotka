import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
/** What the line does next. `done` counts successful loads: without a new one, the end of a load is not a success. */
export function nextRun(run, active, done) {
    if (active)
        return run.phase === 'loading' ? run : { phase: 'loading', since: done, id: run.id + 1 };
    if (run.phase !== 'loading')
        return run;
    return { ...run, phase: done === run.since ? 'off' : 'finishing' };
}
export function TopLoader(props) {
    return props.variant === 'progress'
        ? _jsx(ProgressLoader, { ...props })
        : _jsx(LaserLoader, { active: props.active, label: props.label });
}
const LASER_PASS_MS = 700;
function LaserLoader({ active, label = 'Загрузка' }) {
    const [visible, setVisible] = useState(active);
    const name = useRef(label);
    if (active) {
        name.current = label;
        if (!visible)
            setVisible(true);
    }
    useEffect(() => {
        if (active || !visible)
            return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setVisible(false);
            return;
        }
        // A hidden tab may delay CSS animation events.
        const timeout = window.setTimeout(() => setVisible(false), LASER_PASS_MS + 50);
        return () => window.clearTimeout(timeout);
    }, [active, visible]);
    if (!visible)
        return null;
    return _jsx("div", { role: "progressbar", "aria-label": name.current, className: "fixed inset-x-0 top-[env(safe-area-inset-top)] z-10 h-0.5 overflow-hidden print:hidden", children: _jsx("div", { "aria-hidden": "true", className: "shm-pwa-laser h-full bg-primary", style: { animationDuration: `${LASER_PASS_MS}ms` }, onAnimationIteration: () => { if (!active)
                setVisible(false); } }) });
}
/** The line at the top: creeps towards 90% while something loads, runs to the right edge only after a success.
 *  daisyUI moves the value with a .3s transition and switches it off for prefers-reduced-motion. */
function ProgressLoader({ active, done, label = 'Загрузка' }) {
    const bar = useRef(null);
    const name = useRef(label);
    if (active)
        name.current = label;
    const [run, setRun] = useState({ phase: 'off', since: done, id: 0 });
    const next = nextRun(run, active, done);
    if (next !== run)
        setRun(next);
    useLayoutEffect(() => {
        const line = bar.current;
        if (!line || run.phase === 'off')
            return;
        if (run.phase === 'finishing') {
            line.value = 100;
            const timer = window.setTimeout(() => setRun((current) => ({ ...current, phase: 'off' })), 400);
            return () => window.clearTimeout(timer);
        }
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        line.value = still ? 60 : 10;
        if (still)
            return;
        const timer = window.setInterval(() => { line.value += (90 - line.value) * 0.12; }, 300);
        return () => window.clearInterval(timer);
    }, [run.phase, run.id]);
    if (next.phase === 'off')
        return null;
    // A new load gets a new element: it starts from the left instead of running back from the right edge.
    return _jsx("progress", { ref: bar, max: 100, "aria-label": name.current, "aria-valuetext": name.current, className: "progress progress-primary fixed inset-x-0 top-[env(safe-area-inset-top)] z-10 h-0.5 w-full rounded-none" }, next.id);
}
