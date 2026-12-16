export type Run = {
    phase: 'off' | 'loading' | 'finishing';
    since: number;
    id: number;
};
/** What the line does next. `done` counts successful loads: without a new one, the end of a load is not a success. */
export declare function nextRun(run: Run, active: boolean, done: number): Run;
export type TopLoaderProps = {
    active: boolean;
    /** Count of successful loads. Raise it when one ends well: only then does the line run to the end. */
    done: number;
    label?: string;
    /** Progress is the only indicator; the field stays for callers that already pass it. */
    variant?: 'progress';
};
/** The line at the top: creeps towards 90% while something loads, runs to the right edge only after a success.
 *  daisyUI moves the value with a .3s transition and switches it off for prefers-reduced-motion. */
export declare function TopLoader({ active, done, label }: TopLoaderProps): import("react").JSX.Element | null;
