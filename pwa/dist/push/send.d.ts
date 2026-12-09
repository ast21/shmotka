import type { PushRecord } from './store.js';
export type VapidKeys = {
    subject: string;
    publicKey: string;
    privateKey: string;
};
/** `url` is a path of this site: the service worker opens nothing else. */
export type PushMessage = {
    title: string;
    body: string;
    url: string;
    tag?: string;
};
/** The keys from environment variables, or undefined when push is not set up. */
export declare function vapidFromEnv(env: unknown): VapidKeys | undefined;
/** 'gone': the subscription no longer exists and must be forgotten. */
export declare function sendPush(record: PushRecord, message: PushMessage, vapid: VapidKeys, send?: typeof fetch): Promise<'sent' | 'gone' | 'failed'>;
