import { Hono, type Context, type Env } from 'hono';
import type { PushStore } from './store.js';
import { type PushMessage, type VapidKeys } from './send.js';
export type PushRoutesOptions<E extends Env = any> = {
    /** The signed-in person; null or undefined → 401. */
    user: (c: Context<E>) => string | number | null | undefined | Promise<string | number | null | undefined>;
    store: (c: Context<E>) => PushStore;
    /** Server secrets; undefined → push is switched off. */
    vapid: (c: Context<E>) => VapidKeys | undefined;
    /** The test notification. It shows on a locked screen: no personal data. */
    message?: PushMessage;
    /** Pause before the test, so the person can leave the app. Workers keep waitUntil alive for 30 s. */
    delayMs?: number;
    /** Which push services the server may call. */
    allowEndpoint?: (url: URL) => boolean;
    fetch?: typeof fetch;
    sleep?: (ms: number) => Promise<unknown>;
    waitUntil?: (c: Context<E>, work: Promise<unknown>) => void;
};
/** The push services of the browsers. The address comes from the client, and the server posts to it. */
export declare const isPushService: (url: URL) => boolean;
export declare function pushRoutes<E extends Env = any>(options: PushRoutesOptions<E>): Hono<{
    Variables: {
        pushUser: string;
    };
}, import("hono/types").BlankSchema, "/">;
