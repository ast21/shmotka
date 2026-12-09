import { RefreshCw } from 'lucide-react';

export function Home({ load, time }: { load: () => void; time: string }) {
  return <>
    <section className="flex flex-col gap-2 rounded-xl border border-line bg-base-200 p-4">
      <h2 className="font-display text-lg font-semibold">Первая страница</h2>
      <p className="text-sm text-muted">Меню справа, темы, проверка обновлений и офлайн-экран уже работают. Замените этот блок своим экраном.</p>
    </section>
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-base-200 p-4">
      <p className="text-sm text-muted">Верхняя полоса доходит до края после успешной загрузки.</p>
      <button type="button" className="btn btn-primary" onClick={load}><RefreshCw size={16} />Загрузить с задержкой</button>
      {time && <p role="status" className="font-mono text-sm text-success">Ответ сервера: {time}</p>}
    </section>
  </>;
}
