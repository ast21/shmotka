// One description of the application, shared by the server (manifest, document, service worker)
// and the client (AppShell). Nothing here is about a project's domain.
import type { LucideIcon } from 'lucide-react';

export type MenuItem = {
  href: string;
  label: string;
  icon?: LucideIcon;
  /** Short name of the section: `data-menu-nav` and `data-tab` carry it. Defaults to the href. */
  id?: string;
};

export type ManifestIcon = { src: string; sizes: string; type: string; purpose?: string };

export type ManifestScreenshot = { src: string; sizes: string; type: string; form_factor?: 'wide' | 'narrow'; label?: string };

export type Accent =
  | 'ideahub' | 'iskra' | 'finance' | 'inbox' | 'til'
  /** An own colour: for the dark theme, optionally for the light one and for the text on it. */
  | { dark: string; light?: string; fg?: string };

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

const HEX = /^#[0-9a-f]{6}$/i;

export function definePwa(config: PwaConfig): PwaConfig {
  if (!/^[a-z][a-z0-9-]*$/.test(config.id)) throw new Error(`definePwa: id «${config.id}» — латиницей, цифрами и дефисом`);
  if (!config.name) throw new Error('definePwa: нужно name');
  if (!/^\/(?!\/)/.test(config.icon)) throw new Error('definePwa: icon — путь на своём сайте, например /icon-192.png');
  if (typeof config.accent !== 'string') {
    for (const color of [config.accent.dark, config.accent.light, config.accent.fg]) {
      if (color !== undefined && !HEX.test(color)) throw new Error(`definePwa: цвет «${color}» — в виде #rrggbb`);
    }
  }
  return config;
}
