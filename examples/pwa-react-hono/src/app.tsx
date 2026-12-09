// The whole application: the shell of shmotka/pwa and the project's screens inside it.
// The same component renders on the server (the first screen) and in the browser.
import { useState } from 'react';
import { AppShell } from 'shmotka/pwa/react';
import { pwa, TITLES } from './app.config';
import { Home } from './pages/home';
import { Notifications } from './pages/notifications';

export function App({ path, version }: { path: string; version: string }) {
  const [loading, setLoading] = useState({ active: false, done: 0 });
  const [time, setTime] = useState('');

  async function load() {
    setLoading((l) => ({ ...l, active: true }));
    try {
      const response = await fetch('/api/slow', { cache: 'no-store' });
      if (!response.ok) throw new Error(String(response.status));
      setTime((await response.json() as { time: string }).time);
      setLoading((l) => ({ active: false, done: l.done + 1 })); // done grows only after a success
    } catch {
      setTime('');
      setLoading((l) => ({ ...l, active: false }));
    }
  }

  return <AppShell app={pwa} title={TITLES[path]} version={version} current={path} loading={loading} busy={loading.active}>
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {path === '/notifications' ? <Notifications /> : <Home load={() => void load()} time={time} />}
    </div>
  </AppShell>;
}
