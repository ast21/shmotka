// The frame of the application: sticky header, drawer on the left, themes, update check, optional bottom
// navigation and the loading line. It knows nothing about a project's screens: they come as children,
// and links are plain <a href>, so a project keeps its own router (or none).
import { useEffect, useRef, type ReactNode } from 'react';
import { Check, RefreshCw, TriangleAlert, X } from 'lucide-react';
// The drawer opens by the burger, returns focus and scrolls to the current item.
import '../../../js/menu.js';
import { connectPwa } from '../../../js/pwa.js';
import type { MenuItem, PwaConfig } from '../config.js';
import { EYEBROW, ThemeSwitch } from './theme-switch.js';
import { Breadcrumbs, type Breadcrumb } from './breadcrumbs.js';
import { ModeMark } from './mode-mark.js';
import { TopLoader, type TopLoaderProps } from './top-loader.js';

export type AppShellProps = {
  app: PwaConfig;
  /** Title of the current screen, the <h1> of the header. */
  title: string;
  /** Optional links to ancestor pages, from the broadest to the nearest. */
  breadcrumbs?: readonly Breadcrumb[];
  /** Version of the page: the update check compares /health with it. */
  version: string;
  /** href of the current section: marked in the drawer and in the dock. */
  current?: string;
  /** Drawer items when they depend on the person (permissions); app.menu by default. */
  menu?: MenuItem[];
  /** Dock items; app.dock by default, false to hide. */
  dock?: MenuItem[] | false;
  /** href to highlight in the dock while its screen is still loading. */
  pending?: string;
  loading?: TopLoaderProps;
  /** The screen is changing (aria-busy). */
  busy?: boolean;
  /** Name of a new screen for screen readers, announced without moving focus. */
  announce?: string;
  /** Extra controls on the right of the header. */
  headerActions?: ReactNode;
  /** Extra blocks of the drawer, between the sections and the appearance. */
  menuExtra?: ReactNode;
  healthUrl?: string;
  children?: ReactNode;
};

const key = (item: MenuItem) => item.id ?? item.href;

const MENU_BUTTON = 'btn btn-ghost btn-square h-11 w-11 shrink-0';
const HEADER_PADDING = 'px-4 pb-1 pt-[calc(env(safe-area-inset-top)+var(--spacing))]';

function AppMenu({ name, items, current, version, extra }: { name: string; items: MenuItem[]; current?: string; version: string; extra?: ReactNode }) {
  return <dialog id="app-menu" data-shm-menu="" className="modal modal-start" aria-labelledby="app-menu-title">
    {/* showModal() focuses the element with the autofocus attribute: the panel, not the × */}
    <div className="modal-box ms-[max(0px,calc((100%-64rem)/2))] flex h-dvh max-h-dvh w-80 max-w-[88vw] flex-col gap-0 overflow-hidden border-e border-line bg-base-200 p-0 outline-none" tabIndex={-1} autoFocus ref={(box) => { box?.setAttribute('autofocus', ''); }}>
      <header className={`flex shrink-0 items-center gap-2 border-b border-line ${HEADER_PADDING}`}>
        <form method="dialog">
          <button className={MENU_BUTTON} aria-label="Закрыть меню"><X size={22} aria-hidden="true" /></button>
        </form>
        <h2 id="app-menu-title" className="truncate font-display text-xl font-bold">{name}</h2>
      </header>

      <div data-shm-menu-body="" className="flex min-h-0 grow flex-col gap-4 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {items.length > 0 && <nav aria-label="Разделы приложения" className="flex flex-col gap-1 border-b border-line pb-4">
          <p className={`${EYEBROW} px-3`}>Разделы</p>
          <ul className="menu w-full gap-1 p-0">
            {items.map((item) => {
              const here = item.href === current;
              return <li key={item.href}><a href={item.href} data-menu-nav={key(item)} className={`min-h-12 gap-3 aria-[current=page]:font-semibold${here ? ' menu-active' : ''}`} aria-current={here ? 'page' : undefined}>
                {item.icon && <item.icon size={18} />} {item.label}<Check size={16} className="ms-auto invisible [[aria-current=page]_&]:visible" />
              </a></li>;
            })}
          </ul>
        </nav>}

        {extra}

        <ThemeSwitch />

        <section aria-label="Приложение" className="flex flex-col gap-2 border-t border-line pt-4">
          <p className={`${EYEBROW} px-3`}>Приложение</p>
          <button type="button" data-shm-pwa-check="" data-shm-pwa-compact="" title="Проверить обновления"
            className="group flex min-h-16 w-full cursor-pointer flex-col items-start gap-1 rounded-box border border-line bg-base-100 p-3 text-left hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span className="flex items-center gap-2 font-medium"><RefreshCw size={16} className="shrink-0 text-muted" />Проверить обновления</span>
            <span data-app-result="" data-state="idle" className="pl-6 text-sm text-muted data-[state=latest]:text-success data-[state=error]:text-warning data-[state=update]:text-primary-text">Нажмите, чтобы проверить</span>
            <span className="mt-1 ml-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-base-200 px-2.5 py-1 font-mono text-xs">
              <span className="text-success">{`v${version}`}</span>
              <span className="relative inline-grid min-h-3 place-items-center">
                <span className="group-data-[shm-pwa-state]:invisible"><ModeMark /></span>
                <span aria-hidden="true" className="absolute inset-0 hidden place-items-center group-data-[shm-pwa-state=checking]:grid"><span className="loading loading-spinner loading-xs motion-reduce:hidden" /><span className="hidden motion-reduce:inline">…</span></span>
                <span aria-hidden="true" className="absolute inset-0 hidden place-items-center text-success group-data-[shm-pwa-state=latest]:grid"><Check size={12} /></span>
                <span aria-hidden="true" className="absolute inset-0 hidden place-items-center text-warning group-data-[shm-pwa-state=error]:grid"><TriangleAlert size={12} /></span>
              </span>
            </span>
          </button>
          <span data-shm-pwa-status="" data-shm-pwa-show-update="" role="status" className="sr-only" />
        </section>
      </div>
    </div>
    <form method="dialog" className="modal-backdrop"><button tabIndex={-1} aria-label="Закрыть меню" /></form>
  </dialog>;
}

/** The result of a manual check stays next to the button, with its time, after the short status is gone. */
function keepCheckResult(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('[data-shm-pwa-status]');
  const button = root.querySelector<HTMLElement>('[data-shm-pwa-check]');
  const result = root.querySelector<HTMLElement>('[data-app-result]');
  if (!status || !button || !result) return () => {};
  const time = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
  const observer = new MutationObserver(() => {
    const text = status.textContent?.trim();
    if (!text) return;
    const state = button.dataset.shmPwaState ?? 'update';
    result.dataset.state = state;
    result.textContent = text[0].toUpperCase() + text.slice(1) + (state === 'checking' ? '' : ' · ' + time.format(new Date()));
  });
  observer.observe(status, { childList: true, characterData: true, subtree: true });
  return () => observer.disconnect();
}

/** A tap on a notification: the service worker asks the open app to show the screen.
 *  `shmotka:open` is cancelable — a project with its own router calls preventDefault() and navigates itself. */
function openFromNotification() {
  const sw = globalThis.navigator?.serviceWorker;
  if (!sw) return () => {};
  const onMessage = (event: MessageEvent) => {
    if (event.data?.type !== 'shmotka:notification') return;
    const url = new URL(String(event.data.url), location.origin);
    if (url.origin !== location.origin) return;
    const path = url.pathname + url.search + url.hash;
    const wanted = new CustomEvent('shmotka:open', { cancelable: true, detail: { url: path } });
    if (window.dispatchEvent(wanted) && path !== location.pathname + location.search + location.hash) location.assign(path);
  };
  sw.addEventListener('message', onMessage);
  sw.startMessages?.();
  return () => sw.removeEventListener('message', onMessage);
}

export function AppShell({
  app, title, breadcrumbs = [], version, current, menu = app.menu, dock = app.dock, pending, loading, busy, announce,
  headerActions, menuExtra, healthUrl, children,
}: AppShellProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stopResult = keepCheckResult(root.current!);
    const stopOpen = openFromNotification();
    const pwa = connectPwa();
    return () => { pwa?.stop(); stopResult(); stopOpen(); };
  }, []);

  const tabs = dock || [];
  return <div ref={root} data-shm-menu-swipe="app-menu" data-shm-pwa="" data-shm-pwa-manual="" data-version={version} data-health={healthUrl} aria-busy={busy || undefined}>
    <div id="shm-screen" className={`mx-auto flex max-w-5xl flex-col gap-5 px-4 ${tabs.length ? 'pb-[calc(env(safe-area-inset-bottom)+6rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+1.5rem)]'}`}>
      <header className={`navbar sticky top-0 z-[5] -mx-4 w-auto min-h-0 gap-2 border-b border-line bg-base-100 ${HEADER_PADDING}`}>
        <button type="button" data-shm-menu-open="app-menu" className={MENU_BUTTON} aria-haspopup="dialog" aria-controls="app-menu" aria-expanded="false" aria-label="Меню приложения">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 9h16M4 15h11" /></svg>
        </button>
        <div className="min-w-0 flex-1"><Breadcrumbs parents={breadcrumbs} title={title} /></div>
        {headerActions && <div className="navbar-end w-auto shrink-0">{headerActions}</div>}
      </header>
      <AppMenu name={app.name} items={menu} current={current} version={version} extra={menuExtra} />
      <div data-shm-pwa-update="" hidden className="items-center justify-between gap-2 rounded-xl border border-line bg-primary-soft p-3 text-sm text-primary-text [&:not([hidden])]:flex">
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0"><ModeMark className="text-primary-text" globe={14} logo="h-3" /></span>
          <span role="status">Вышла версия <span data-shm-pwa-latest="" className="font-mono font-semibold" /></span>
        </span>
        <button type="button" data-shm-pwa-apply="" className="btn btn-primary btn-sm shrink-0">Обновить</button>
      </div>
      <main id="shm-content" className="flex flex-col gap-5">{children}</main>
      <p role="status" className="sr-only">{announce}</p>
    </div>
    {tabs.length > 0 && <nav data-shm-dock="" className="dock dock-sm border-t border-line bg-base-200 px-2 pt-1 pb-[env(safe-area-inset-bottom)] lg:right-auto lg:bottom-4 lg:left-1/2 lg:w-[28rem] lg:-translate-x-1/2 lg:rounded-box lg:border lg:pb-1 [&>a]:mb-0" aria-label="Разделы">
      {tabs.map((item) => {
        const highlighted = item.href === (pending ?? current);
        return <a key={item.href} href={item.href} data-tab={key(item)} aria-current={item.href === current ? 'page' : undefined} className={highlighted ? 'dock-active text-primary' : ''}>
          {item.icon && <item.icon size={22} />}<span className="dock-label">{item.label}</span>
        </a>;
      })}
    </nav>}
    {loading && <TopLoader {...loading} />}
  </div>;
}
