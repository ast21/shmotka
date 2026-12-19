# PWA на shmotka/pwa: React + Hono

Минимальное приложение на Cloudflare Workers: готовая оболочка (шапка, меню слева, темы, WEB/PWA, обновления,
нижние вкладки, верхняя полоса загрузки, офлайн-экран), две страницы и тестовые уведомления.

## Взять себе

```bash
tag=$(git ls-remote --tags --refs --sort=-v:refname https://github.com/ast21/shmotka | head -n1 | sed 's|.*refs/tags/||')   # последний релиз
git clone --depth 1 --branch "$tag" https://github.com/ast21/shmotka /tmp/shmotka
cp -R /tmp/shmotka/examples/pwa-react-hono/. .     # в папку нового проекта
```

Дальше замените: `src/app.config.ts` (название, значок, акцент, разделы), значки в `public/`,
`name` в `package.json` и `wrangler.jsonc`, имя базы `pwa-demo` в `wrangler.jsonc` и в скриптах `db:*`.
В `.gitignore` проекта должны остаться строки из `.gitignore` этой папки.

## Запустить на компьютере

Нужны Node 22 и новее и npm.

```bash
npm install
cp .dev.vars.example .dev.vars   # впишите VAPID_SUBJECT: свою почту mailto:… или адрес сайта https://…
npm run vapid                    # добавит пару ключей в .dev.vars
npm run db:migrate:local         # таблица подписок в локальной D1
npm run dev                      # http://localhost:8787
```

`localhost` браузер считает защищённым, поэтому service worker и уведомления работают и без HTTPS.
Без ключей VAPID всё остальное работает, а экран «Уведомления» говорит, что они не настроены.

## Выложить

```bash
npx wrangler login                      # или переменная CLOUDFLARE_API_TOKEN (Workers Scripts и D1: Edit)
npx wrangler d1 create pwa-demo         # id из ответа — в wrangler.jsonc, поле database_id
npm run db:migrate
npm run deploy
npx shmotka-vapid                       # новая пара для боевого окружения, не та, что локально
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put VAPID_SUBJECT
curl https://<адрес>/health             # {"ok":true,"version":"0.1.0"}
```

Каждый выпуск: поднимите `version` в `package.json` и выполните `npm run deploy`. Открытые приложения сами
предложат обновиться.

| Секрет | Что это |
| --- | --- |
| `VAPID_PUBLIC_KEY` | открытый ключ, уходит в браузер |
| `VAPID_PRIVATE_KEY` | закрытый ключ, только на сервере |
| `VAPID_SUBJECT` | `mailto:…` или `https://…` — как служба уведомлений может связаться с отправителем (Apple требует) |

Смена пары ключей отключает все подписки: людям придётся включить уведомления заново.

## Вход: обязательно замените

В примере нет входа: **каждый браузер — отдельный «человек»** (cookie `demo_device`). Так тестовый стенд
открывается без учётных записей, и каждый видит только своё устройство, но записать подписку может любой, кто знает адрес.
В настоящем проекте в `pushRoutes({ user })` верните вошедшего человека:

```ts
app.use('/api/push/*', requireSignIn);                       // ваша проверка Cloudflare Access или сессии
app.route('/api/push', pushRoutes<Env>({ user: (c) => c.get('user')?.id, … }));
```

и в таблице подписок сделайте `user_id` внешним ключом на людей с `ON DELETE CASCADE`.
На выходе из аккаунта вызовите `disablePush()` из `shmotka/pwa/react`.
Приватные ответы отдавайте с `Cache-Control: no-store`; в `statics` service worker — только открытые файлы.

## Проверить на iPhone

Нужны iOS 16.4 или новее и HTTPS-адрес.

1. Откройте адрес в Safari → «Поделиться» → «На экран „Домой“», запустите приложение оттуда.
2. «Уведомления» → «Включить уведомления» → разрешить.
3. «Отправить тестовое», сверните приложение и заблокируйте экран: через 15 секунд придёт уведомление.
4. Нажмите на него — откроется экран «Уведомления».
5. «Отключить уведомления» — новые уведомления на это устройство не приходят.

## Что где

| Файл | Что |
| --- | --- |
| `src/app.config.ts` | настройки приложения |
| `src/app.tsx`, `src/pages/` | оболочка и страницы |
| `src/worker.ts` | документ, манифест, `/sw.js`, `/health`, маршруты уведомлений |
| `migrations/` | таблица подписок — копия `shmotka/pwa/migrations/push_subscriptions.sql` |
| `scripts/build.mjs` | CSS, клиентский скрипт и шрифты в `public/` |

Подробности пакета — README Shmotka, раздел «PWA: готовая оболочка».
