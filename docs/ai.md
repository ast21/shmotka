# Интерфейс в стиле Shmotka — правила для нейронки

Проект оформлен дизайн-системой **Shmotka** (https://github.com/ast21/shmotka): Tailwind CSS v4 + daisyUI 5 с темой Shmotka.
Собирай интерфейс только из классов daisyUI, утилит Tailwind и утилит Shmotka ниже. Своих CSS-классов и стилей не пиши.
Готовые фрагменты (раскладки, счётчики, статусы, прогресс, карта активности, пустое состояние, уведомления, история версий)
лежат в `node_modules/shmotka/examples/snippets/` и на витрине https://shmotka.pages.dev — начинай с них.

## Подключение (уже сделано в проекте, для справки)

```css
@import "tailwindcss";
@plugin "daisyui" { themes: false; }
@import "shmotka";
```

Шрифты Space Grotesk, Inter, JetBrains Mono — своими файлами: `@import "shmotka/fonts";` в CSS и `npx shmotka-fonts public/fonts` (сайт отдаёт их по `/fonts/`). Google Fonts не подключать.
Тема: `shmotka-dark` / `shmotka-light` в `data-theme` на `<html>`; без атрибута — по настройке системы.
Акцент проекта: `data-accent="ideahub|iskra|finance|inbox|til"` на `<html>` или `--shm-accent` в CSS. Telegram Mini App: `import { connectTelegram } from 'shmotka/telegram'; connectTelegram();`.
Для PWA на собственном HTML используй фрагмент «PWA: версия и обновление» и `/pwa.js` из `npx shmotka-pwa public/pwa.js`.
Для React + Hono используй готовую оболочку ниже.

## Цвет

- Никаких hex, `rgb()` и цветов палитры Tailwind (`bg-gray-*`, `text-blue-*`) — только смысловые классы:
  - фон и поверхности: `bg-base-100` (страница), `bg-base-200` (карточки, панели, таблицы), `bg-base-300` (вложенный уровень, дорожки, наведение);
  - текст: `text-base-content` (основной), `text-muted` (подписи, метаданные), `text-subtle` (только декор);
  - линии: `border-line` (разделители, рамки карточек), `border-line-strong` (пунктир, заметные рамки);
  - акцент: `btn-primary`, `text-primary`, `bg-primary-soft` + `text-primary-text` (мягкая подложка и текст на ней);
  - состояния: `success`, `warning`, `error`, `info` у компонентов (`badge-success`, `alert-warning`) и мягкие подложки `bg-success-soft`, `bg-warning-soft`, `bg-danger-soft`, `bg-info-soft`;
  - карта активности: `bg-heat-0` … `bg-heat-4`;
  - метки (значки привычек, теги, категории): восемь разных цветов `tag-1` … `tag-8` — `bg-tag-3/15 text-tag-3` для плитки, `bg-tag-3 text-on-color` для заливки. Это единственный способ получить разные цвета: `secondary` и `accent` — акцент проекта. Цвет метки не должен быть единственным носителем смысла.
- **Один акцент.** `btn-primary` — одно главное действие на экране. `secondary` и `accent` daisyUI — тот же цвет, не используй их для разнообразия.
- Статус показывай словом и формой, не только цветом: `badge badge-soft badge-success` + `<span class="status status-success">` + «Готово».

## Шрифт и текст

- Заголовки — `font-display` (Space Grotesk), `font-semibold`. Текст — шрифт по умолчанию (Inter).
- Машинное — `font-mono` (JetBrains Mono): версии, номера, идентификаторы, надписи над числами (`font-mono text-xs uppercase tracking-widest text-muted`).
- Версия — `font-mono text-success` («v0.2.0»).
- Интерфейс по-русски, по делу: кнопка называет действие («Записать», «Начать проект»), уведомление — результат («Сохранено»),
  ошибка — что случилось и что сделать («Не получилось сохранить: нет связи. Попробуйте ещё раз»).
- Даты по-человечески: «сегодня», «вчера», «14 ноября»; время — 24 часа.

## Форма

- Тонкие линии вместо теней: карточка — `card bg-base-200 border border-line`. Тень (`shadow-lg`) — только у всплывающего: меню, окно, уведомление.
- Скругления — классами `rounded-sm` (6px), `rounded-md` (10px), `rounded-lg` (14px), `rounded-xl` (22px, крупные карточки на телефоне), `rounded-box`.
- Сначала сводка, потом подробности: счётчики (`stats`), статусы, следующий шаг (`bg-primary-soft`) — вверху; детали ниже или в скрываемых панелях.
- Пустое состояние подсказывает первый шаг: пунктирная рамка, одна строка и кнопка (фрагмент «Пустое состояние»).

## Компоненты daisyUI, которые чаще всего нужны

`btn`, `input`, `select`, `textarea`, `fieldset`, `checkbox`, `toggle`, `badge`, `status`, `card`, `table`, `stats`, `progress`,
`radial-progress`, `steps`, `tabs` (`tabs-box` — переключатель вида, `tabs-border` — вкладки раздела), `join`, `menu`, `drawer`
(страница с боковым меню), `dropdown`, `modal`, `toast` + `alert`, `timeline` (история версий), `dock` (нижняя навигация на телефоне), `filter`.

Для загрузки с неизвестной длительностью используй верхний `<progress>` из
`examples/snippets/pwa/14-top-loader.html` и `createTopLoader` из `shmotka/top-loader`.
Модуль скрывает полосу после завершения всех запросов, переданных в `run()`.

## Анимации

Пакеты для анимации не нужны. Движение — только полезное: показать, что изменилось, и не мешать. Всё отключается при «уменьшить движение» (`motion-safe:` и `motion-reduce:`).

- **Нажатие:** `transition-colors duration-200 motion-safe:active:scale-90`.
- **Появление элемента:** `transition duration-300 motion-safe:starting:scale-50 motion-safe:starting:opacity-0` (вариант `starting:` Tailwind v4).
- **Раскрывающаяся панель:** `grid grid-rows-[0fr] → grid-rows-[1fr]` + `opacity`, внутри `min-h-0 overflow-hidden`; на закрытой панели `inert`.
  Фрагмент — `examples/snippets/components/12-reveal.html`. Высоту (`height`) не анимируй.
- **Переезд между списками или вкладками** (отметка перелетает в «Готово»): `animate()` и `named()` из `shmotka/motion`.
  Браузерный View Transitions API, где его нет — изменение происходит сразу.

```ts
import { animate, named } from 'shmotka/motion';
import { flushSync } from 'react-dom';

animate(() => setTab('done'), flushSync);                 // React: вторым аргументом flushSync
<li style={named(`habit-${id}`)}>…</li>                    // уникальное имя на странице
```

Если нужны свайпы, пружины или перетаскивание — сначала предложи пакет и добавь его в Shmotka (`shmotka/motion` новой версией), а не в проект.

Меню на собственном HTML — **левая панель** из бургера (`examples/snippets/pwa/15-pwa-menu.html`, длинный список —
`16-menu-long.html`) и `import 'shmotka/menu'` (без сборки — `npx shmotka-menu public/menu.js`).
Нижнюю выезжающую панель и выпадашку под меню приложения не делай. `dock`, `dropdown` и `modal` — для своего:
основные разделы, действия над записью, форма или подтверждение.
В кнопке «Меню приложения» — Lucide Menu 22 px, в пунктах с подписями — 18 px. Пункты группируй, текущий отмечай
`aria-current="page"` + `menu-active` + галочкой. Пункты проекта — перед версией и проверкой обновлений.
Плашка нового релиза остаётся вне меню. Для свайпа используй `data-shm-menu-swipe="app-menu"` на оболочке.
В SPA после перехода не ставь фокус на заголовок: в Safari и установленном приложении он обводится синим.
Название нового экрана объяви невидимой строкой (`sr-only` с `role="status"`).

Для нового приложения на React + Hono возьми `AppShell` из `shmotka/pwa/react`, подключи `shmotka/pwa.css` и следуй примеру
`examples/pwa-react-hono` из репозитория Shmotka. Оболочка уже включает левое меню со свайпом, хлебные крошки,
переключатель темы, проверку обновлений и индикатор загрузки. Название, значки, акцент и разделы задай через `definePwa`.

Метка режима (`examples/snippets/pwa/17-pwa-mode.html`): во вкладке — Globe + WEB, в установленном приложении — логотип PWA.
Только CSS (`standalone:` — `display-mode: standalone` или `data-shm-app` на `<html>` от iOS-оболочки);
не вставляй логотип PWA отдельно от этой пары и не определяй режим скриптом.

## Иконки и доступность

- Иконки — Lucide, 16px в кнопках и строках, 22px в нижней навигации, цвет `currentColor`. Эмодзи в интерфейсе не используем.
- Видимый фокус у всего интерактивного — даёт daisyUI, не отключай `outline`.
- Цели касания на телефоне — от 44px. Анимации уважают `prefers-reduced-motion` (`motion-safe:`).
