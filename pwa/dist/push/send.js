// One Web Push message: encryption (RFC 8291) and VAPID (RFC 8292) by @block65/webcrypto-web-push.
import { buildPushPayload } from '@block65/webcrypto-web-push';
/** The keys from environment variables, or undefined when push is not set up. */
export function vapidFromEnv(env) {
    const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = (env ?? {});
    return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : undefined;
}
/** 'gone': the subscription no longer exists and must be forgotten. */
export async function sendPush(record, message, vapid, send = fetch) {
    const request = await buildPushPayload({ data: { ...message }, options: { ttl: 300, urgency: 'high' } }, { endpoint: record.endpoint, expirationTime: null, keys: { p256dh: record.p256dh, auth: record.auth } }, vapid);
    const response = await send(record.endpoint, { ...request, body: request.body, redirect: 'manual' });
    if (response.status === 404 || response.status === 410)
        return 'gone';
    if (response.ok)
        return 'sent';
    console.error(`web push: the push service answered ${response.status}`);
    return 'failed';
}
