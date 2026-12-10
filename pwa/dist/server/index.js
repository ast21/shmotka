// Server side of the PWA: the HTML document, the manifest and the service worker.
import { html, raw } from 'hono/html';
import { THEME_COLORS, themeKey, themeScript } from '../theme.js';
export { definePwa } from '../config.js';
export { THEME_COLORS, themeKey, themeScript } from '../theme.js';
export { serviceWorker } from './sw.js';
export function htmlDocument(options) {
    const { app, title, body, css, head = '', manifest = '/manifest.webmanifest', favicon = '/favicon.svg', appleTouchIcon = '/apple-touch-icon.png', appleStartupImages = [], serviceWorker = '/sw.js', lang = 'ru', } = options;
    const accent = typeof app.accent === 'string' ? html `data-accent="${app.accent}"`
        : raw(`style="--shm-accent:${app.accent.dark}${app.accent.light ? `;--shm-accent-light:${app.accent.light}` : ''}${app.accent.fg ? `;--shm-accent-fg:${app.accent.fg}` : ''}"`);
    const register = serviceWorker
        ? html `<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('${raw(serviceWorker)}').catch(function () {});</script>` : '';
    return html `<!doctype html>
<html lang="${lang}" ${accent} class="[@media(display-mode:standalone)]:touch-pan-x [@media(display-mode:standalone)]:touch-pan-y"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title} — ${app.name}</title>
<meta name="theme-color" content="${THEME_COLORS.dark}" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="${THEME_COLORS.light}" media="(prefers-color-scheme: light)">
<script>${raw(themeScript(themeKey(app.id)))}</script>
<link rel="manifest" href="${manifest}" crossorigin="use-credentials">
<link rel="icon" href="${favicon}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${appleTouchIcon}">
${appleStartupImages.map(({ href, media }) => html `<link rel="apple-touch-startup-image" href="${href}" media="${media}">`)}
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${app.shortName ?? app.name}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
${head}
<link rel="stylesheet" href="${css}">
</head>
<body class="bg-base-100 text-base-content min-h-screen pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
${body}
${register}
</body></html>`;
}
/** The web app manifest, to answer at /manifest.webmanifest. */
export function webManifest(app) {
    return {
        name: app.name,
        short_name: app.shortName ?? app.name,
        description: app.description,
        lang: 'ru',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: THEME_COLORS.dark,
        theme_color: THEME_COLORS.dark,
        icons: app.icons ?? [{ src: app.icon, sizes: '192x192', type: 'image/png' }],
    };
}
