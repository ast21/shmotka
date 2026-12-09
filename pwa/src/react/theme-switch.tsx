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
  return <fieldset className="flex flex-col gap-2">
    <legend className={`${EYEBROW} mb-2 px-3`}>Оформление</legend>
    <div className="grid grid-cols-3 gap-2">
      {THEMES.map(({ value, label, icon: Icon }) => <label key={value} className="relative flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-box border border-line bg-base-100 px-1 py-2 text-xs hover:bg-base-300 has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:font-semibold has-[:checked]:text-primary-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
        <input type="radio" name="theme" value={value} data-theme-choice="" className="peer sr-only" defaultChecked={value === 'system'} />
        <Icon size={18} />
        <span>{label}</span>
        <Check size={12} className="absolute top-1.5 right-1.5 hidden peer-checked:block" />
      </label>)}
    </div>
  </fieldset>;
}
