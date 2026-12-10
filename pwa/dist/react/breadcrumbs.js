import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ChevronRight } from 'lucide-react';
export function Breadcrumbs({ parents, title }) {
    const heading = _jsx("h1", { className: "truncate font-display text-xl font-bold", children: title });
    if (!parents.length)
        return heading;
    return _jsx("nav", { className: "min-w-0", "aria-label": "\u0425\u043B\u0435\u0431\u043D\u044B\u0435 \u043A\u0440\u043E\u0448\u043A\u0438", children: _jsxs("ol", { className: "flex min-w-0 items-center gap-1", children: [parents.map(({ href, label }, index) => (_jsxs("li", { className: index === parents.length - 1
                        ? 'flex min-w-0 max-w-[40%] items-center gap-1'
                        : 'hidden min-w-0 max-w-[25%] items-center gap-1 sm:flex', children: [_jsx("a", { href: href, className: "link link-hover truncate text-sm text-muted", children: label }), _jsx(ChevronRight, { className: "shrink-0 text-muted", size: 14, "aria-hidden": "true" })] }, href))), _jsx("li", { className: "min-w-0 flex-1", "aria-current": "page", children: heading })] }) });
}
