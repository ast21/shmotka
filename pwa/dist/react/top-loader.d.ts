export type Run = {
    phase: 'off' | 'loading' | 'finishing';
    since: number;
    id: number;
};
/** What the line does next. `done` counts successful loads: without a new one, the end of a load is not a success. */
export declare function nextRun(run: Run, active: boolean, done: number): Run;
export type TopLoaderProps = {
    active: boolean;
    label?: string;
} & ({
    variant: 'laser';
} | {
    variant?: 'progress';
    /** Count of successful loads. Raise it when one ends well: only then does the line run to the end. */
    done: number;
});
export declare function TopLoader(props: TopLoaderProps): import("react").JSX.Element | null;
