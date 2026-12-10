import { ChevronRight } from 'lucide-react';

export type Breadcrumb = { href: string; label: string };

export function Breadcrumbs({ parents, title }: { parents: readonly Breadcrumb[]; title: string }) {
  const heading = <h1 className="truncate font-display text-xl font-bold">{title}</h1>;
  if (!parents.length) return heading;

  return <nav className="min-w-0" aria-label="Хлебные крошки">
    <ol className="flex min-w-0 items-center gap-1">
      {parents.map(({ href, label }, index) => (
        <li key={href} className={index === parents.length - 1
          ? 'flex min-w-0 max-w-[40%] items-center gap-1'
          : 'hidden min-w-0 max-w-[25%] items-center gap-1 sm:flex'}>
          <a href={href} className="link link-hover truncate text-sm text-muted">{label}</a>
          <ChevronRight className="shrink-0 text-muted" size={14} aria-hidden="true" />
        </li>
      ))}
      <li className="min-w-0 flex-1" aria-current="page">{heading}</li>
    </ol>
  </nav>;
}
