import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The frame of the application: sticky header, drawer on the left, themes, update check, optional bottom
// navigation and the loading line. It knows nothing about a project's screens: they come as children,
// and links are plain <a href>, so a project keeps its own router (or none).
import { useEffect, useRef } from 'react';
import { Check, RefreshCw, TriangleAlert, X } from 'lucide-react';
// The drawer opens by the burger, returns focus and scrolls to the current item.
import '../../../js/menu.js';
import { connectPwa } from '../../../js/pwa.js';
import { EYEBROW, ThemeSwitch } from './theme-switch.js';
import { Breadcrumbs } from './breadcrumbs.js';
import { ModeMark } from './mode-mark.js';
import { TopLoader } from './top-loader.js';
const key = (item) => item.id ?? item.href;
const MENU_BUTTON = 'btn btn-ghost btn-square h-11 w-11 shrink-0';
const HEADER_PADDING = 'px-4 pb-1 pt-[calc(env(safe-area-inset-top)+var(--spacing))]';
function AppMenu({ name, items, current, version, extra }) {
    return _jsxs("dialog", { id: "app-menu", "data-shm-menu": "", className: "modal modal-start", "aria-labelledby": "app-menu-title", children: [_jsxs("div", { className: "modal-box ms-[max(0px,calc((100%-64rem)/2))] flex h-dvh max-h-dvh w-80 max-w-[88vw] flex-col gap-0 overflow-hidden border-e border-line bg-base-200 p-0 outline-none", tabIndex: -1, autoFocus: true, ref: (box) => { box?.setAttribute('autofocus', ''); }, children: [_jsxs("header", { className: `flex shrink-0 items-center gap-2 border-b border-line ${HEADER_PADDING}`, children: [_jsx("form", { method: "dialog", children: _jsx("button", { className: MENU_BUTTON, "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043C\u0435\u043D\u044E", children: _jsx(X, { size: 22, "aria-hidden": "true" }) }) }), _jsx("h2", { id: "app-menu-title", className: "truncate font-display text-xl font-bold", children: name })] }), _jsxs("div", { "data-shm-menu-body": "", className: "flex min-h-0 grow flex-col gap-4 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]", children: [items.length > 0 && _jsxs("nav", { "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B\u044B \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F", className: "flex flex-col gap-1 border-b border-line pb-4", children: [_jsx("p", { className: `${EYEBROW} px-3`, children: "\u0420\u0430\u0437\u0434\u0435\u043B\u044B" }), _jsx("ul", { className: "menu w-full gap-1 p-0", children: items.map((item) => {
                                            const here = item.href === current;
                                            return _jsx("li", { children: _jsxs("a", { href: item.href, "data-menu-nav": key(item), className: `min-h-12 gap-3 aria-[current=page]:font-semibold${here ? ' menu-active' : ''}`, "aria-current": here ? 'page' : undefined, children: [item.icon && _jsx(item.icon, { size: 18 }), " ", item.label, _jsx(Check, { size: 16, className: "ms-auto invisible [[aria-current=page]_&]:visible" })] }) }, item.href);
                                        }) })] }), extra, _jsx(ThemeSwitch, {}), _jsxs("section", { "aria-label": "\u041F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435", className: "flex flex-col gap-2 border-t border-line pt-4", children: [_jsx("p", { className: `${EYEBROW} px-3`, children: "\u041F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435" }), _jsxs("button", { type: "button", "data-shm-pwa-check": "", "data-shm-pwa-compact": "", title: "\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F", className: "group flex min-h-16 w-full cursor-pointer flex-col items-start gap-1 rounded-box border border-line bg-base-100 p-3 text-left hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", children: [_jsxs("span", { className: "flex items-center gap-2 font-medium", children: [_jsx(RefreshCw, { size: 16, className: "shrink-0 text-muted" }), "\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F"] }), _jsx("span", { "data-app-result": "", "data-state": "idle", className: "pl-6 text-sm text-muted data-[state=latest]:text-success data-[state=error]:text-warning data-[state=update]:text-primary-text", children: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C" }), _jsxs("span", { className: "mt-1 ml-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-base-200 px-2.5 py-1 font-mono text-xs", children: [_jsx("span", { className: "text-success", children: `v${version}` }), _jsxs("span", { className: "relative inline-grid min-h-3 place-items-center", children: [_jsx("span", { className: "group-data-[shm-pwa-state]:invisible", children: _jsx(ModeMark, {}) }), _jsxs("span", { "aria-hidden": "true", className: "absolute inset-0 hidden place-items-center group-data-[shm-pwa-state=checking]:grid", children: [_jsx("span", { className: "loading loading-spinner loading-xs motion-reduce:hidden" }), _jsx("span", { className: "hidden motion-reduce:inline", children: "\u2026" })] }), _jsx("span", { "aria-hidden": "true", className: "absolute inset-0 hidden place-items-center text-success group-data-[shm-pwa-state=latest]:grid", children: _jsx(Check, { size: 12 }) }), _jsx("span", { "aria-hidden": "true", className: "absolute inset-0 hidden place-items-center text-warning group-data-[shm-pwa-state=error]:grid", children: _jsx(TriangleAlert, { size: 12 }) })] })] })] }), _jsx("span", { "data-shm-pwa-status": "", "data-shm-pwa-show-update": "", role: "status", className: "sr-only" })] })] })] }), _jsx("form", { method: "dialog", className: "modal-backdrop", children: _jsx("button", { tabIndex: -1, "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043C\u0435\u043D\u044E" }) })] });
}
/** The result of a manual check stays next to the button, with its time, after the short status is gone. */
function keepCheckResult(root) {
    const status = root.querySelector('[data-shm-pwa-status]');
    const button = root.querySelector('[data-shm-pwa-check]');
    const result = root.querySelector('[data-app-result]');
    if (!status || !button || !result)
        return () => { };
    const time = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
    const observer = new MutationObserver(() => {
        const text = status.textContent?.trim();
        if (!text)
            return;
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
    if (!sw)
        return () => { };
    const onMessage = (event) => {
        if (event.data?.type !== 'shmotka:notification')
            return;
        const url = new URL(String(event.data.url), location.origin);
        if (url.origin !== location.origin)
            return;
        const path = url.pathname + url.search + url.hash;
        const wanted = new CustomEvent('shmotka:open', { cancelable: true, detail: { url: path } });
        if (window.dispatchEvent(wanted) && path !== location.pathname + location.search + location.hash)
            location.assign(path);
    };
    sw.addEventListener('message', onMessage);
    sw.startMessages?.();
    return () => sw.removeEventListener('message', onMessage);
}
export function AppShell({ app, title, breadcrumbs = [], version, current, menu = app.menu, dock = app.dock, pending, loading, busy, announce, headerActions, menuExtra, healthUrl, children, }) {
    const root = useRef(null);
    useEffect(() => {
        const stopResult = keepCheckResult(root.current);
        const stopOpen = openFromNotification();
        const pwa = connectPwa();
        return () => { pwa?.stop(); stopResult(); stopOpen(); };
    }, []);
    const tabs = dock || [];
    return _jsxs("div", { ref: root, "data-shm-menu-swipe": "app-menu", "data-shm-pwa": "", "data-shm-pwa-manual": "", "data-version": version, "data-health": healthUrl, "aria-busy": busy || undefined, children: [_jsxs("div", { id: "shm-screen", className: `mx-auto flex max-w-5xl flex-col gap-5 px-4 ${tabs.length ? 'pb-[calc(env(safe-area-inset-bottom)+6rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+1.5rem)]'}`, children: [_jsxs("header", { className: `navbar sticky top-0 z-[5] -mx-4 w-auto min-h-0 gap-2 border-b border-line bg-base-100 ${HEADER_PADDING}`, children: [_jsx("button", { type: "button", "data-shm-menu-open": "app-menu", className: MENU_BUTTON, "aria-haspopup": "dialog", "aria-controls": "app-menu", "aria-expanded": "false", "aria-label": "\u041C\u0435\u043D\u044E \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F", children: _jsx("svg", { width: "22", height: "22", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true", children: _jsx("path", { d: "M4 9h16M4 15h11" }) }) }), _jsx("div", { className: "min-w-0 flex-1", children: _jsx(Breadcrumbs, { parents: breadcrumbs, title: title }) }), headerActions && _jsx("div", { className: "navbar-end w-auto shrink-0", children: headerActions })] }), _jsx(AppMenu, { name: app.name, items: menu, current: current, version: version, extra: menuExtra }), _jsxs("div", { "data-shm-pwa-update": "", hidden: true, className: "items-center justify-between gap-2 rounded-xl border border-line bg-primary-soft p-3 text-sm text-primary-text [&:not([hidden])]:flex", children: [_jsxs("span", { className: "flex min-w-0 items-center gap-2", children: [_jsx("span", { className: "shrink-0", children: _jsx(ModeMark, { className: "text-primary-text", globe: 14, logo: "h-3" }) }), _jsxs("span", { role: "status", children: ["\u0412\u044B\u0448\u043B\u0430 \u0432\u0435\u0440\u0441\u0438\u044F ", _jsx("span", { "data-shm-pwa-latest": "", className: "font-mono font-semibold" })] })] }), _jsx("button", { type: "button", "data-shm-pwa-apply": "", className: "btn btn-primary btn-sm shrink-0", children: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C" })] }), _jsx("main", { id: "shm-content", className: "flex flex-col gap-5", children: children }), _jsx("p", { role: "status", className: "sr-only", children: announce })] }), tabs.length > 0 && _jsx("nav", { "data-shm-dock": "", className: "dock dock-sm border-t border-line bg-base-200 px-2 pt-1 pb-[env(safe-area-inset-bottom)] lg:right-auto lg:bottom-4 lg:left-1/2 lg:w-[28rem] lg:-translate-x-1/2 lg:rounded-box lg:border lg:pb-1 [&>a]:mb-0", "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B\u044B", children: tabs.map((item) => {
                    const highlighted = item.href === (pending ?? current);
                    return _jsxs("a", { href: item.href, "data-tab": key(item), "aria-current": item.href === current ? 'page' : undefined, className: highlighted ? 'dock-active text-primary' : '', children: [item.icon && _jsx(item.icon, { size: 22 }), _jsx("span", { className: "dock-label", children: item.label })] }, item.href);
                }) }), loading && _jsx(TopLoader, { ...loading })] });
}
