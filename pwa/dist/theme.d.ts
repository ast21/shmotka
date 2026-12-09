/** Backgrounds of the Shmotka themes: browser frames are painted with them (meta theme-color, manifest). */
export declare const THEME_COLORS: {
    readonly dark: '#0d0f14';
    readonly light: '#f6f7fa';
};
export declare const themeKey: (id: string) => string;
/** A plain script, not a module: it must run before the first paint, not after the page is parsed. */
export declare const themeScript: (key: string) => string;
