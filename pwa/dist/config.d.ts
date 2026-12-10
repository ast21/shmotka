import type { LucideIcon } from 'lucide-react';
export type MenuItem = {
    href: string;
    label: string;
    icon?: LucideIcon;
    /** Short name of the section: `data-menu-nav` and `data-tab` carry it. Defaults to the href. */
    id?: string;
};
export type ManifestIcon = {
    src: string;
    sizes: string;
    type: string;
    purpose?: string;
};
export type ManifestScreenshot = {
    src: string;
    sizes: string;
    type: string;
    form_factor?: 'wide' | 'narrow';
    label?: string;
};
export type Accent = 'ideahub' | 'iskra' | 'finance' | 'inbox' | 'til'
/** An own colour: for the dark theme, optionally for the light one and for the text on it. */
 | {
    dark: string;
    light?: string;
    fg?: string;
};
export type PwaConfig = {
    /** Latin slug: names the static cache (`<id>-static-…`) and the theme choice (`<id>-theme`). */
    id: string;
    name: string;
    shortName?: string;
    description?: string;
    accent: Accent;
    /** Same-origin path of a 192×192 PNG: home screen, notifications, offline page. */
    icon: string;
    /** Icons of the manifest; by default only `icon`. */
    icons?: ManifestIcon[];
    screenshots?: ManifestScreenshot[];
    /** Sections of the application drawer. */
    menu: MenuItem[];
    /** Optional bottom navigation: 3–5 main sections. */
    dock?: MenuItem[];
};
export declare function definePwa(config: PwaConfig): PwaConfig;
