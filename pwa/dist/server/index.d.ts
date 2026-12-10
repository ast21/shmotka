import type { HtmlEscapedString } from 'hono/utils/html';
import type { PwaConfig } from '../config.js';
export { definePwa, type PwaConfig, type MenuItem, type Accent, type ManifestIcon } from '../config.js';
export { THEME_COLORS, themeKey, themeScript } from '../theme.js';
export { serviceWorker, type ServiceWorkerOptions } from './sw.js';
export type Html = HtmlEscapedString | Promise<HtmlEscapedString>;
export type DocumentOptions = {
    app: PwaConfig;
    title: string;
    /** Content of <body>: an html`` fragment, or raw() of markup that is already safe. */
    body: Html;
    /** Address of the compiled CSS. */
    css: string;
    /** Extra tags of <head> (iOS launch screens, preloads). */
    head?: Html;
    manifest?: string;
    favicon?: string;
    appleTouchIcon?: string;
    /** iOS launch images with media queries matching the target screens. */
    appleStartupImages?: readonly {
        href: string;
        media: string;
    }[];
    /** false: do not register a service worker. */
    serviceWorker?: string | false;
    lang?: string;
};
export declare function htmlDocument(options: DocumentOptions): Html;
/** The web app manifest, to answer at /manifest.webmanifest. */
export declare function webManifest(app: PwaConfig): {
    name: string;
    short_name: string;
    description: string | undefined;
    lang: string;
    id: string;
    start_url: string;
    scope: string;
    display: string;
    background_color: "#0d0f14";
    theme_color: "#0d0f14";
    icons: import("../config.js").ManifestIcon[];
};
