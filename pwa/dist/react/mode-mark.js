import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Globe } from 'lucide-react';
/** The PWA logo (webmaxru/progressive-web-apps-logo): P and A follow the text colour, W takes the accent. */
function PwaLogo({ className }) {
    return _jsxs("svg", { viewBox: "0 0 1952 735", className: className, "aria-hidden": "true", children: [_jsx("path", { fill: "currentColor", d: "M1437,603L1493,461L1656,461L1579,244L1675,0L1952,735L1748,735L1701,603L1437,603ZM186,483L307,483C344,483 377,479 405,470L437,374L524,105C517,94 510,84 501,75C456,25 391,0 304,0L0,0L0,735L186,735L186,483ZM347,169C364,187 373,210 373,240C373,270 365,293 350,311C333,330 302,340 256,340L186,340L186,143L257,143C299,143 329,151 347,169Z" }), _jsx("path", { className: "fill-primary", d: "M1262,735L1559,0L1362,0L1160,475L1016,0L864,0L710,475L601,259L502,563L602,735L795,735L935,309L1069,735L1262,735Z" })] });
}
/** The mode mark of Shmotka (examples/snippets/pwa/17-pwa-mode.html): Globe + WEB in a browser tab, the PWA logo in the
 *  installed app. Pure CSS (the standalone: variant — display-mode: standalone or data-shm-app on <html>),
 *  so it is right from the first paint. */
export function ModeMark({ className = 'text-base-content', globe = 12, logo = 'h-2.5' }) {
    return _jsxs("span", { "data-shm-mode": "", className: `inline-grid place-items-center ${className}`, children: [_jsxs("span", { className: "inline-flex items-center gap-1 standalone:hidden", children: [_jsx(Globe, { size: globe, className: "shrink-0" }), _jsx("span", { className: "font-mono text-[11px] font-semibold leading-none tracking-wide", children: "WEB" })] }), _jsxs("span", { className: "hidden items-center standalone:inline-flex", children: [_jsx(PwaLogo, { className: `${logo} w-auto` }), _jsx("span", { className: "sr-only", children: "PWA" })] })] });
}
