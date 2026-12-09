import type { PwaConfig } from '../config.js';
export type ServiceWorkerOptions = {
    app: PwaConfig;
    /** Changes with every release (version, CSS hash): names the static cache. */
    cacheKey: string;
    /** The only things ever cached: exact paths of public static files on this site. */
    statics: string[];
    /** Stylesheet of the offline page, as listed in statics. */
    css: string;
    offline?: {
        title?: string;
        message?: string;
        writeMessage?: string;
        home?: string;
    };
    /** Web Push: show notifications, open the app by a tap. */
    push?: boolean;
    /** Caches of older versions of the project to delete by exact name. */
    purge?: string[];
};
export declare function serviceWorker(options: ServiceWorkerOptions): string;
