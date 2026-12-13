export type Run = {
    phase: 'off' | 'loading' | 'finishing';
    since: number;
    id: number;
};
/** What the line does next. `done` counts successful loads: without a new one, the end of a load is not a success. */
export declare function nextRun(run: Run, active: boolean, done: number): Run;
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
export declare function TopLoader(props: TopLoaderProps): import("react").JSX.Element;
