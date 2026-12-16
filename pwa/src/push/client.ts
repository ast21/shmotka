// The browser side of Web Push, for the current subscription of this device.
export type PushState = 'unavailable' | 'install' | 'unsupported' | 'denied' | 'off' | 'on';

/** 'install': iPhone and iPad give push only to an app added to the Home Screen (iOS 16.4+).
 *  data-shm-app on <html> marks the iOS WKWebView shell: it is already an app, but web push is not
 *  available there, so the feature check below answers 'unsupported' instead of an install hint. */
export function pushSupport(): 'ok' | 'install' | 'unsupported' {
  const nav = navigator as Navigator & { standalone?: boolean };
  const ios = /iP(hone|ad|od)/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  if (ios && !nav.standalone && !window.matchMedia('(display-mode: standalone)').matches
    && !document.documentElement.hasAttribute('data-shm-app')) return 'install';
  return 'serviceWorker' in nav && 'PushManager' in window && 'Notification' in window ? 'ok' : 'unsupported';
}

async function call(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return response;
}

const failed = (response: Response) => new Error(`сервер ответил ${response.status}`);

async function registration() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('приложение ещё не готово, откройте его заново')), 10_000); });
  try { return await Promise.race([navigator.serviceWorker.ready, late]); }
  finally { clearTimeout(timer); }
}

const decode = (value: string) => Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

function sameKey(subscription: PushSubscription, publicKey: string) {
  const used = subscription.options.applicationServerKey;
  if (!used) return true;
  const a = new Uint8Array(used), b = decode(publicKey);
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

async function current() {
  return (await registration()).pushManager.getSubscription();
}

const secretOf = (subscription: PushSubscription) => subscription.toJSON().keys?.auth;

export async function pushState(api = '/api/push'): Promise<{ state: PushState; publicKey?: string }> {
  const support = pushSupport();
  if (support !== 'ok') return { state: support };
  const key = await call(`${api}/key`, 'GET');
  if (key.status === 404) return { state: 'unavailable' };
  if (!key.ok) throw failed(key);
  const { publicKey } = await key.json() as { publicKey: string };
  if (Notification.permission === 'denied') return { state: 'denied', publicKey };
  const subscription = await current();
  if (!subscription || Notification.permission !== 'granted' || !sameKey(subscription, publicKey)) return { state: 'off', publicKey };
  const status = await call(`${api}/status`, 'POST', { endpoint: subscription.endpoint, auth: secretOf(subscription) });
  if (!status.ok) throw failed(status);
  return { state: (await status.json() as { enabled: boolean }).enabled ? 'on' : 'off', publicKey };
}

/** Call it straight from a tap: the permission prompt needs one (iOS), so nothing is awaited before it. */
export async function enablePush(publicKey: string, api = '/api/push'): Promise<'on' | 'off' | 'denied'> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  const manager = (await registration()).pushManager;
  const subscribe = () => manager.subscribe({ userVisibleOnly: true, applicationServerKey: decode(publicKey) });
  let subscription = await manager.getSubscription();
  if (subscription && !sameKey(subscription, publicKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await subscribe();
  let saved = await call(`${api}/subscription`, 'PUT', subscription.toJSON());
  if (saved.status === 409) {
    await subscription.unsubscribe();
    subscription = await subscribe();
    saved = await call(`${api}/subscription`, 'PUT', subscription.toJSON());
  }
  if (!saved.ok) throw failed(saved);
  return 'on';
}

/** Switch off on this device (also the thing to call on sign-out). */
export async function disablePush(api = '/api/push') {
  const subscription = await current();
  if (!subscription) return;
  const { endpoint } = subscription;
  await subscription.unsubscribe();
  // The device is already silent; a row the server could not delete now goes away at the next send (410).
  await call(`${api}/subscription`, 'DELETE', { endpoint }).catch(() => {});
}

/** Asks the server to push this device after a pause; returns the pause in seconds. */
export async function testPush(api = '/api/push'): Promise<number> {
  const subscription = await current();
  if (!subscription) throw new Error('уведомления на этом устройстве выключены');
  const response = await call(`${api}/test`, 'POST', { endpoint: subscription.endpoint });
  if (!response.ok) throw failed(response);
  return (await response.json() as { delaySeconds: number }).delaySeconds;
}
