export type PushState = 'unavailable' | 'install' | 'unsupported' | 'denied' | 'off' | 'on';
/** 'install': iPhone and iPad give push only to an app added to the Home Screen (iOS 16.4+).
 *  data-shm-app on <html> marks the iOS WKWebView shell: web push does not work there even when
 *  the APIs exist, so the answer is always 'unsupported'. */
export declare function pushSupport(): 'ok' | 'install' | 'unsupported';
export declare function pushState(api?: string): Promise<{
    state: PushState;
    publicKey?: string;
}>;
/** Call it straight from a tap: the permission prompt needs one (iOS), so nothing is awaited before it. */
export declare function enablePush(publicKey: string, api?: string): Promise<'on' | 'off' | 'denied'>;
/** Switch off on this device (also the thing to call on sign-out). */
export declare function disablePush(api?: string): Promise<void>;
/** Asks the server to push this device after a pause; returns the pause in seconds. */
export declare function testPush(api?: string): Promise<number>;
