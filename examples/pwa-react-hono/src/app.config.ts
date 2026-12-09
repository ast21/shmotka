// Everything a new project changes first: name, icons, accent, sections.
import { Bell, House } from 'lucide-react';
import { definePwa } from 'shmotka/pwa/config';

export const pwa = definePwa({
  id: 'pwa-demo',
  name: 'Мой проект',
  shortName: 'Проект',
  description: 'Заготовка приложения на Shmotka',
  accent: 'ideahub', // or an own colour: { dark: '#e8590c', light: '#b8440a' }
  icon: '/icon-192.png',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  menu: [
    { id: 'home', href: '/', label: 'Главная', icon: House },
    { id: 'notifications', href: '/notifications', label: 'Уведомления', icon: Bell },
  ],
  // Bottom navigation is optional: delete these lines to have the drawer only.
  dock: [
    { id: 'home', href: '/', label: 'Главная', icon: House },
    { id: 'notifications', href: '/notifications', label: 'Уведомления', icon: Bell },
  ],
});

export const TITLES: Record<string, string> = { '/': 'Главная', '/notifications': 'Уведомления' };
