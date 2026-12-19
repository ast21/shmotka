# Shmotka

Тема [daisyUI](https://daisyui.com), шпаргалка готовых фрагментов и оболочка PWA для моих личных проектов: IdeaHub, Искра, Личные финансы и всё новое.
Один набор токенов — общий вид у всех проектов, под проект меняется только цвет акцента.
Тёмная тема — основа, светлая выведена из неё.

Shmotka **не содержит** Tailwind и daisyUI: проект ставит их сам, рядом, а Shmotka задаёт им вид.

## Подключение

```bash
npm i tailwindcss daisyui github:ast21/shmotka#v0.12.2
```

В главном CSS проекта:

```css
@import "tailwindcss";
@plugin "daisyui" { themes: false; }   /* встроенные темы daisyUI не нужны */
@import "shmotka";
```

Шрифты — своими файлами, без Google Fonts. В тот же CSS:

```css
@import "shmotka/fonts";   /* Inter, JetBrains Mono, Space Grotesk — @font-face с адресами /fonts/… */
```

и скопировать файлы туда, откуда сайт отдаёт `/fonts/` (в CI — то же с `--check`):

```bash
npx shmotka-fonts public/fonts
```

Обновление — сменить тег в `package.json` (`#v0.12.2`), `npm i` и `npx shmotka-fonts public/fonts`.

**Витрина и документация** с инструкциями подключения, фрагментами в обеих темах, переключателем акцента
и кнопкой «Скопировать» — https://shmotka.pages.dev (собирается `npm run showcase` в `showcase/dist`).

### Laravel (Vite)

`npm i -D tailwindcss @tailwindcss/vite daisyui github:ast21/shmotka#v0.12.2`, в `vite.config.js` — плагин `tailwindcss()`,
в `resources/css/app.css` — строки выше, шрифты — `npx shmotka-fonts public/fonts`.
В `layouts/app.blade.php`: `<html data-theme="shmotka-dark" data-accent="finance">` и `@vite('resources/css/app.css')`.

### React (Vite)

То же: `@tailwindcss/vite` в `vite.config.ts`, три строки в `src/index.css`, `data-theme` и `data-accent` на `<html>` в `index.html`.

### Telegram Mini App

```js
import { connectTelegram } from 'shmotka/telegram';
connectTelegram();                           // тема и акцент — из Telegram, шапка окна — в цвет фона
connectTelegram({ telegramAccent: false });  // акцент проекта, тема — из Telegram
```

### Верхний индикатор загрузки

Тонкая полоса из Inbox появляется сверху, пока приложение ждёт данные. Возьми разметку
`<progress>` из `examples/snippets/pwa/14-top-loader.html` и передай её в модуль:

```js
import { createTopLoader } from 'shmotka/top-loader';

const loader = createTopLoader(document.getElementById('top-loader'));
const response = await loader.run(() => fetch('/api/state'));
```

Используй один экземпляр на страницу. `run()` возвращает результат или повторно выбрасывает
ошибку запроса. Полоса остаётся видимой, пока выполняется хотя бы один переданный запрос.

### PWA: готовая оболочка (React + Hono)

Целое приложение вместо фрагментов: проект задаёт название, значок, акцент, разделы и пишет свои страницы.
Минимальный пример с шагами запуска и деплоя — [`examples/pwa-react-hono`](examples/pwa-react-hono). Фрагменты и
`shmotka/pwa` (раздел ниже) остаются как были: проектам на них переходить не обязательно.

```bash
npm i github:ast21/shmotka#v0.12.2 react react-dom lucide-react hono
npm i @block65/webcrypto-web-push          # только если нужны уведомления
```

```css
@import "tailwindcss";
@plugin "daisyui" { themes: false; }
@import "shmotka";
@import "shmotka/pwa.css";                  /* классы оболочки */
```

| Подпуть | Где | Что |
| --- | --- | --- |
| `shmotka/pwa/config` | везде | `definePwa({ id, name, accent, icon, menu, dock? })` |
| `shmotka/pwa/react` | браузер и SSR | `AppShell`, `TopLoader`, `ThemeSwitch`, `ModeMark`, `PushSettings`, `disablePush` |
| `shmotka/pwa/server` | сервер | `htmlDocument`, `webManifest`, `serviceWorker`, `themeScript` |
| `shmotka/pwa/push` | сервер | `pushRoutes` (Hono), `d1PushStore`, `sqlPushStore`, `memoryPushStore`, `vapidFromEnv` |
| `shmotka/pwa/push/client` | браузер | `pushState`, `enablePush`, `disablePush`, `testPush` — для своего экрана |
| `shmotka/pwa/migrations/push_subscriptions.sql` | база | таблица подписок (SQLite, D1) |

Зависимости `react`, `lucide-react`, `hono` и `@block65/webcrypto-web-push` необязательные: проекту, которому нужна
только тема, ничего из этого не ставится.

Для заставки iOS передайте в `htmlDocument` параметр `appleStartupImages`. Для каждого PNG задайте `href` и `media` с размерами экрана в CSS-пикселях, плотностью и ориентацией. Размер PNG равен разрешению устройства в физических пикселях. Android формирует заставку из значка и цветов манифеста.

Для верхнего индикатора передайте в `AppShell` настройку `loading={{ active, done }}`: `done` растёт после каждой
удачной загрузки, и только тогда полоса доходит до правого края и исчезает.

**Конфиг и оболочка**

```tsx
export const pwa = definePwa({
  id: 'finance', name: 'Финансы', accent: 'finance', icon: '/icon-192.png',
  menu: [{ id: 'family', href: '/family', label: 'Семья', icon: Users }],
  dock: [{ id: 'home', href: '/', label: 'Главная', icon: House }],   // необязательно
});

<AppShell app={pwa} title={title} version={VERSION} current={path} loading={{ active, done }}>
  {страница}
</AppShell>
```

`id` задаёт имя кеша (`<id>-static-…`) и ключ выбранной темы (`<id>-theme`). Ссылки — обычные `<a href>`:
свой роутер перехватывает их сам, оболочка о нём не знает. Дополнительно: `menu` и `dock` — когда пункты зависят
от прав человека, `pending` — подсветка раздела, который ещё открывается, `headerActions`, `menuExtra`,
`announce` — название нового экрана для скринридера.

Для вложенной страницы передайте `breadcrumbs` со ссылками на родительские страницы:

```tsx
<AppShell app={pwa} version={VERSION} title="Shmotka UI"
  breadcrumbs={[{ href: '/', label: 'Идеи' }]}>
  {страница}
</AppShell>
```

Текущая страница берётся из `title`. На узком экране остаётся ближайший родитель.
Компонент `Breadcrumbs` из `shmotka/pwa/react` можно использовать отдельно с `parents` и `title`.

Меню также открывается движением вправо от точки в 24–56 CSS-пикселях от левого края.
Горизонтальный свайп влево внутри открытой панели закрывает её. Оболочка не отменяет системные жесты. Для карты или карусели добавьте `data-shm-no-menu-swipe` на её контейнер.

`loading.done` растёт только после удачной загрузки: тогда полоса плавно доходит до правого края, при ошибке или
отмене просто исчезает.

**Сервер.** `htmlDocument` отдаёт `<head>` (акцент, тема до первой отрисовки, манифест, iOS, регистрация service
worker). `serviceWorker({ app, cacheKey, css, statics })` кеширует **только** перечисленные файлы: страницу,
`/api/` или чужой адрес в списке он не примет. Страницы и ответы API всегда идут в сеть; без сети — экран «Нет связи».
`/health` отдаёт `{ "version": "…" }` — по нему приложение узнаёт о новой версии.

**События для проекта**

```js
addEventListener('shmotka:pwa-update', (e) => { if (draft()) e.preventDefault(); });      // не обновляться сейчас
addEventListener('shmotka:open', (e) => { e.preventDefault(); router.go(e.detail.url); }); // нажали на уведомление
```

**Уведомления (по желанию).** `serviceWorker({ …, push: true })`, маршруты и экран:

```ts
app.route('/api/push', pushRoutes({
  user: (c) => c.get('user')?.id,                   // без входа — 401
  store: (c) => d1PushStore(c.env.DB),              // или свой PushStore: find, save, remove
  vapid: (c) => vapidFromEnv(c.env),                // нет секретов — уведомления выключены
  message: { title: 'Тестовое уведомление', body: 'Всё работает.', url: '/notifications' },
}));
```

```tsx
<PushSettings />   // включить, отправить тестовое, отключить
```

- Ключи: `npx shmotka-vapid`, секреты `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`; для каждого окружения своя пара.
- Тестовое уведомление сервер отправляет через 15 секунд (`waitUntil`, в Workers — не дольше 30 с) на устройство,
  которое попросило. Личных данных в нём быть не должно: оно видно на заблокированном экране.
- Каждый видит и меняет только свои подписки. Изменяющие запросы принимаются только со своего источника (`Origin`)
  и в JSON. Сервер обращается только к службам уведомлений Apple, Google, Mozilla и Microsoft.
- Подписка принадлежит браузеру. Если на нём вошёл другой человек и открыл настройки, прежняя подписка снимается.
  Пока он их не открыл, уведомления прежнего ещё приходят — на выходе из аккаунта вызывайте `disablePush()`.
- Нажатие открывает только адрес своего сайта.
- iPhone и iPad: iOS 16.4+, только из приложения на экране «Домой».

### PWA: метка, проверка и обновление

Для сайтов, которые ставятся на телефон (манифест + service worker). Модуль по желанию: подключается и убирается целиком.

- Метка режима рядом с версией (WEB во вкладке, логотип PWA в приложении — см. «Метка режима»). Нажатие на версию — «Проверить обновления».
  При ручной проверке внутри метки появляется индикатор, затем галочка или знак ошибки. Текст результата доступен для скринридера.
  Логотип — [webmaxru/progressive-web-apps-logo](https://github.com/webmaxru/progressive-web-apps-logo), автор разрешает свободно использовать и менять.
- Сам узнаёт о новой версии: при открытии, при возврате в приложение, раз в 30 минут и когда вернулась сеть.
  Новая версия — когда `/health` отвечает `{ "version": "…" }` не той, что вшита в страницу (`data-version`).
  Запрос идёт без кэша; service worker проекта должен пропускать `/health` в сеть.
- Плашка «Вышла версия X» с кнопкой «Обновить»: скачивает новый service worker, ждёт его (до 5 с) и перезагружает страницу.

Подключить:

1. Разметка — фрагмент «PWA: версия и обновление» (`examples/snippets/pwa/13-pwa.html`): `data-shm-pwa` с `data-version`, кнопка
   `data-shm-pwa-check` с `data-shm-pwa-compact`, область `data-shm-pwa-status` с `sr-only` и плашка `data-shm-pwa-update` с `hidden`, внутри — `data-shm-pwa-latest`
   и кнопка `data-shm-pwa-apply`. Свой адрес проверки — `data-health="/version"`.
2. Скрипт: `npx shmotka-pwa public/pwa.js` (в CI — то же с `--check`) и `<script type="module" src="/pwa.js"></script>`.
   Можно положить `/pwa.js` в кэш service worker, тогда без сети страница не ругается на скрипт.
3. Отменить обновление (например, не отправлен текст):

```js
addEventListener('shmotka:pwa-update', (e) => { if (draft()) e.preventDefault(); });
```

Убрать: разметку с `data-shm-pwa*`, тег `<script src="/pwa.js">`, файл `public/pwa.js`, шаг `shmotka-pwa` в сборке и `/pwa.js` из кэша service worker.

### Меню на собственном HTML

В готовых HTML-фрагментах кнопка-бургер в шапке открывает панель слева во всю высоту экрана.
Короткий пример — [`examples/snippets/pwa/15-pwa-menu.html`](examples/snippets/pwa/15-pwa-menu.html), длинный — [`examples/snippets/pwa/16-menu-long.html`](examples/snippets/pwa/16-menu-long.html).
Нижней выезжающей панели в контракте нет: на телефоне и на компьютере меню одинаковое.

**Когда это меню, а когда что-то другое:**

| Нужно | Берите |
| --- | --- |
| Разделы приложения из бургера, настройки, версия и проверка обновлений — от пары пунктов до нескольких десятков | левое меню PWA |
| Основные 3–5 разделов, которые должны быть под рукой всегда | `dock` внизу на телефоне, боковая колонка на компьютере (`examples/snippets/layouts/12-mobile.html`, `02-page-sidebar.html` в той же папке) |
| Пара действий над одной записью | `dropdown` у самой записи |
| Форма или подтверждение | `modal` |

Что в меню есть и что проект меняет сам:

- **Группы** — `<nav aria-labelledby="…">` с подписью и `<ul class="menu">`; пунктов и групп сколько угодно, между группами `border-t`.
- **Длинный список** прокручивается внутри панели, заголовок и × остаются на месте. Страница под меню не листается.
  При открытии текущий пункт выводится в видимую часть.
- **Текущее состояние** — `aria-current="page"` плюс `menu-active`, жирный текст и галочка: видно не только по цвету.
  Для выбора из вариантов — обычные radio с подписями.
- **Закрытие** — ×, нажатие на фон, Escape, переход по ссылке из меню. Фокус возвращается на бургер.
  Ссылку, при нажатии на которую меню должно остаться открытым, пометьте `data-shm-menu-keep`.
- **Без лишней обводки** — при открытии фокус получает сама панель (`tabindex="-1" autofocus` на `modal-box`), а не ×;
  Tab ведёт на × и дальше по пунктам. После касания скрипт ничего не фокусирует.
- **iPhone** — отступы под вырез и полоску «домой» (`env(safe-area-inset-*)`). Атрибут `data-shm-menu-swipe="app-menu"` на оболочке
  включает свайп рядом с левым краем и закрытие свайпом влево внутри панели. Сам край остаётся системному жесту «Назад».

Подключить:

1. Разметка — бургер с `data-shm-menu-open="app-menu"`, `aria-haspopup="dialog"`, `aria-controls`, `aria-expanded="false"`
   и `<dialog id="app-menu" data-shm-menu class="modal modal-start" aria-labelledby="…">` из фрагмента.
2. Скрипт — один из двух вариантов:
   - сборка (React, Vite): `import 'shmotka/menu';`
   - без сборки: `npx shmotka-menu public/menu.js` (в CI — то же с `--check`) и `<script type="module" src="/menu.js"></script>`.
3. Права доступа к страницам по-прежнему проверяет проект: пункт, которого человеку не положено видеть, не выводите.
4. Если в меню есть версия и проверка обновлений (`shmotka/pwa`), плашку `data-shm-pwa-update` оставьте вне меню —
   она покажет новую версию и при закрытом меню. `data-shm-pwa-show-update` на статусе повторит номер версии внутри.

До 0.9.0 фрагмент 15 был выпадающим окном на Popover API. Уже сделанная по нему разметка продолжает работать:
`shmotka/pwa` не менялся. Переходить на drawer можно, когда удобно.

### Метка режима: WEB или PWA

Там, где метка помечает, как открыта страница (у версии, в плашке обновления, в меню), показывается:
во вкладке браузера — Lucide Globe и **WEB**, в установленном приложении — логотип **PWA**.
Разметка — [`examples/snippets/pwa/17-pwa-mode.html`](examples/snippets/pwa/17-pwa-mode.html), оба варианта лежат в ней рядом, а виден нужный.

Переключает чистый CSS — вариант `standalone:` из темы (`standalone:hidden`, `hidden standalone:inline-flex`,
`not-standalone:…`): `display-mode: standalone` или атрибут `data-shm-app` на `<html>`, который iOS-оболочка
(WKWebView) ставит с начала загрузки. Скрипта нет, поэтому нет и мигания.
JS-запасного варианта (`navigator.standalone`) намеренно нет: добавим, только если на настоящем устройстве
media-запрос не сработает.

## Темы

`shmotka-dark` и `shmotka-light`. Без атрибута тема следует системной настройке. Явно — атрибутом:

```html
<html data-theme="shmotka-dark">
```

## Цвет проекта

Готовые акценты — атрибутом на `<html>`:

| `data-accent` | Проект | Тёмная / светлая |
| --- | --- | --- |
| `ideahub` (по умолчанию) | IdeaHub, фиолетовый | `#8b7dff` / `#5b4bdb` |
| `iskra` | Искра, синий | `#5aa9ff` / `#1f74ba` |
| `finance` | Личные финансы, бирюзовый | `#3ccfb4` / `#0f7f6c` |
| `inbox` | Inbox, оранжевый | `#ff8a3d` / `#b34a00` |
| `til` | TIL, жёлтый | `#f2c94c` / `#8a6a00` |

Свой цвет — одна-две переменные, остальное (мягкая подложка, цвет ссылок) выводится само:

```css
:root {
  --shm-accent: #e8590c;        /* акцент для тёмной темы */
  --shm-accent-light: #b8440a;  /* по желанию: акцент для светлой, иначе выводится из первого */
  --shm-accent-fg: #ffffff;     /* по желанию: текст на акценте */
}
```

Правило: акцент на фоне — не меньше 4.5:1 в обеих темах. Новый пресет добавляется в `theme/tokens.json` — проверка контраста в CI проверит его сама.

## Что даёт Shmotka

- **Компоненты daisyUI** в стиле системы: `btn`, `badge`, `card`, `input`, `checkbox`, `progress`, `table`, `modal`, `tabs`, `menu`, `drawer`…
  `primary`, `secondary` и `accent` daisyUI — один и тот же акцент проекта (принцип «один акцент»).
- **Утилиты Tailwind** для того, чего нет в daisyUI: `text-muted`, `text-subtle`, `border-line`, `border-line-strong`,
  `bg-primary-soft`, `text-primary-text`, `bg-success-soft` (и `warning`/`danger`/`info`), `bg-heat-0…4`, `bg-tag-1…8` (метки: 8 разных цветов для значков, тегов и категорий; плитка — `bg-tag-3/15 text-tag-3`), `bg-status-idea`,
  `font-display` (Space Grotesk), `font-mono` (JetBrains Mono), скругления `rounded-sm/md/lg/xl` по токенам.
- **CSS-переменные** `--shm-*` для своих стилей: `--shm-bg`, `--shm-surface`, `--shm-fg-muted`, `--shm-primary-soft`, `--shm-sidebar-w`…

- **Доводка daisyUI** под правила системы: у обычной кнопки рамка как у полей, активный пункт меню — мягкая подложка акцента.
- **Шпаргалка** `examples/snippets/` — готовые фрагменты только на классах daisyUI и Tailwind: компоненты, страница с боковым меню,
  документ со скрываемыми оглавлением и панелью, счётчики, статусы и фильтры, прогресс (полоса, сегменты, кольцо, этапы),
  карта активности, переключатель вида, пустое состояние, уведомление, история версий, мобильный экран.
- **Правила для нейронок** `docs/ai.md` — скопируйте в `CLAUDE.md` проекта (или сошлитесь на `node_modules/shmotka/docs/ai.md`).

## Как устроено

```
shmotka/
├── theme/              токены, сгенерированный CSS, шрифты и команда копирования
├── pwa/
│   ├── src/            browser, react, server и push
│   ├── dist/           сгенерированные JS и типы для установки из Git
│   ├── cli/            команды копирования скриптов и генерации VAPID-ключей
│   └── migrations/     таблица подписок
├── ui/                 индикатор загрузки для проектов без React
├── telegram/           подключение темы Telegram
├── examples/
│   ├── snippets/       компоненты, раскладки и PWA; входят в пакет
│   └── pwa-react-hono/ готовое приложение; хранится в репозитории
├── showcase/           сборка витрины shmotka.pages.dev
├── docs/               правила использования
├── scripts/            сборка и проверки
└── test/               тесты и проверки установки пакета
```

Витрина выкладывается на Cloudflare Pages после каждого мержа в `main` (`.github/workflows/pages.yml`,
секреты `CLOUDFLARE_API_TOKEN` и `CLOUDFLARE_ACCOUNT_ID`).

## Версии

История изменений — в [`CHANGELOG.md`](CHANGELOG.md). Рабочий PR добавляет один фрагмент `changes/<id>-<суффикс>.md`
(`CHANGELOG.md` и версии в манифестах в нём не правятся). Пример `changes/211-a3f9.md`:

```markdown
---
bump: minor
title: Поиск по задачам
---
#задачи #поиск
- Добавили поиск по названию задачи.
```

После мержа в `main` workflow **Prepare release** держит один PR `Release X.Y.Z` из ветки `release/next`: собирает фрагменты
в запись `CHANGELOG.md` и ставит версию в `package.json`, `package-lock.json` и примере (`scripts/release-version.sh`).
Его squash-merge создаёт тег `vX.Y.Z` и релиз на GitHub, а витрина выкладывается на Cloudflare Pages с того же коммита.
Собранные `theme/shmotka.css` и `pwa/dist` лежат в git и обновляются в обычных PR.

### Настройка релизов

1. GitHub App с правами **Contents** и **Pull requests: Read and write**, секреты `RELEASE_APP_ID` и `RELEASE_APP_PRIVATE_KEY`
   (иначе релизный PR создаётся от `GITHUB_TOKEN`: нужно включить «Allow GitHub Actions to create and approve pull requests»
   и вручную запускать CI релизного PR).
2. Для `main` — обязательная проверка `check` и **Require branches to be up to date before merging**; релизный PR — **Squash and merge**.
3. Ruleset для ветки `release/next` (запрет создания, обновления и удаления; bypass только у GitHub App).
4. Секреты `CLOUDFLARE_API_TOKEN` и `CLOUDFLARE_ACCOUNT_ID` для витрины.
Правила работы над проектом (в том числе для нейронок) — в [`CLAUDE.md`](CLAUDE.md).

---
Создано из [ideahub-project-template](https://github.com/ast21/ideahub-project-template).
