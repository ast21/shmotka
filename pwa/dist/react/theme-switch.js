import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
const THEMES = [
    { value: 'system', label: 'Системная', icon: Monitor },
    { value: 'light', label: 'Светлая', icon: Sun },
    { value: 'dark', label: 'Тёмная', icon: Moon },
];
export const EYEBROW = 'font-mono text-xs uppercase tracking-widest text-muted';
/** Appearance, chosen on this device. The script of <head> (themeScript) applies and keeps the choice. */
export function ThemeSwitch() {
    useEffect(() => { window.dispatchEvent(new Event('shmotka:theme-sync')); }, []);
    return _jsxs("fieldset", { className: "flex flex-col gap-2", children: [_jsx("legend", { className: `${EYEBROW} mb-2 px-3`, children: "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435" }), _jsx("div", { className: "grid grid-cols-3 gap-2", children: THEMES.map(({ value, label, icon: Icon }) => _jsxs("label", { className: "relative flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-box border border-line bg-base-100 px-1 py-2 text-xs hover:bg-base-300 has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:font-semibold has-[:checked]:text-primary-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary", children: [_jsx("input", { type: "radio", name: "theme", value: value, "data-theme-choice": "", className: "peer sr-only", defaultChecked: value === 'system' }), _jsx(Icon, { size: 18 }), _jsx("span", { children: label }), _jsx(Check, { size: 12, className: "absolute top-1.5 right-1.5 hidden peer-checked:block" })] }, value)) })] });
}
