import { type ReactNode } from 'react';
import '../../../js/menu.js';
import type { MenuItem, PwaConfig } from '../config.js';
import { type Breadcrumb } from './breadcrumbs.js';
import { type TopLoaderProps } from './top-loader.js';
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
export declare function AppShell({ app, title, breadcrumbs, version, current, menu, dock, pending, loading, busy, announce, headerActions, menuExtra, healthUrl, children, }: AppShellProps): import("react").JSX.Element;
