# Shmotka — договорённости

## О проекте
- Что это: тема и шпаргалка готовых фрагментов daisyUI для личных проектов (идея #12 в IdeaHub). Общий вид для всех проектов,
  под проект меняется только акцент. Tailwind и daisyUI проект ставит сам — Shmotka их не содержит.
- Стек: Node 22, без рантайм-зависимостей. Tailwind CSS v4 + daisyUI 5 — peer- и dev-зависимости.
  Оболочке PWA нужны необязательные peer-зависимости: React, lucide-react, Hono и для уведомлений `@block65/webcrypto-web-push`.
- Пакет описан полями `files`, `exports` и `bin` в `package.json`. Карта папок — в README.
- Оболочка PWA: исходники `pwa/src` (TypeScript), в git и в пакете — собранный `pwa/dist` (`npm run build`); руками его не править.
  В оболочке нет ничего про предметную область проектов.
- Источник правды — `theme/tokens.json`. `theme/shmotka.css` генерируется `npm run build` и коммитится
  (проекты ставят пакет прямо из GitHub-тега, сборки при установке нет). Руками его не править.
- Проверки: `npm ci && npm run check` — актуальность `theme/shmotka.css` и `pwa/dist`, контраст в обеих темах для каждого акцента,
  тесты (в том числе из tarball) и чистый старт примера через `wrangler dev` (нужна сеть для `npm install`).
- Новый цвет или акцент — только через `theme/tokens.json`; контраст ниже 4.5:1 для текста CI не пропустит.
- Шпаргалка `examples/snippets/`: первая строка `<!-- @snippet title="…" about="…" -->`, только классы daisyUI, Tailwind и утилиты Shmotka —
  без `<style>`, hex-цветов и палитры Tailwind (проверяет `test/snippets.test.mjs`). Новый фрагмент сам попадает на витрину.
- Правила для нейронок проектов — `docs/ai.md`; меняется вместе с темой и шпаргалкой.
- Деплой: релиз = тег `vX.Y.Z`; проекты подключают `npm i github:ast21/shmotka#vX.Y.Z`.
  Витрина `npm run showcase` → `showcase/dist` → Cloudflare Pages, проект `shmotka` (https://shmotka.pages.dev), `.github/workflows/pages.yml` после мержа релизного PR (на том же коммите, что тег).

## Как работаем (общее для всех проектов из ideahub-project-template)
- **Одна задача — один PR — один фрагмент изменений.** Добавь `changes/<id>-<случайный суффикс>.md`, например `changes/211-a3f9.md`
  (`<id>` — номер задачи IdeaHub). В обычном PR оставь `CHANGELOG.md`, `.github/release-commits.txt` и поля версий
  в `package.json`, `package-lock.json` и `examples/pwa-react-hono/package.json` без правок: их обновляет `scripts/release-version.sh`
  в релизном PR. Заголовок PR описывает задачу, номер версии в нём не нужен.
- Во фрагменте укажи `bump: major|minor|patch` и `title: Короткое название` между строками `---`. Ниже — строка хэштегов и пункты
  понятным языком для человека, а не для разработчика (их увидит владелец в Telegram). Пример есть в [README.md](README.md#версии).
- `patch` — исправления, `minor` — новые возможности, `major` — большие перемены. Релиз использует самый высокий bump
  среди собранных фрагментов. До явного `major` версия остаётся `0.x`.
- Ветка → PR → CI зелёный → **squash-merge** в `main`. После мержа **Prepare release** держит один открытый PR `Release X.Y.Z`
  из ветки `release/next`: он собирает фрагменты, пишет запись в `CHANGELOG.md`, обновляет версии хуком и удаляет фрагменты.
  Его тоже сливай **squash-merge**. Затем `release.yml` создаёт тег `vX.Y.Z` и GitHub-релиз на коммите мержа, а `pages.yml`
  выкладывает витрину из того же коммита. Проекты ставят `github:ast21/shmotka#vX.Y.Z`: в теге `package.json` совпадает с версией.
- Собранные файлы (`theme/shmotka.css`, `pwa/dist`) версии не содержат и правятся в обычных PR вместе с исходниками (`npm run build`),
  релизный PR их не трогает. Хук `scripts/release-version.sh` меняет только версии в манифестах и lock-файле.
- Релизному PR нужны секреты GitHub App `RELEASE_APP_ID` и `RELEASE_APP_PRIVATE_KEY`, чтобы CI запускался сам. Пока App нет,
  workflow использует `GITHUB_TOKEN`: CI на релизном PR запускай вручную (**Approve workflows to run** или закрыть и открыть PR заново).
- Все проверки проекта — в `scripts/check.sh`, CI запускает его на каждый PR. Новое поведение — новый тест.
- Секреты — только в переменных окружения и секретах GitHub/хостинга, никогда в коде.

## IdeaHub
- Проект — реализация идеи из IdeaHub, номер в `.ideahub` (`idea_id`). Коннектор: MCP `ideahub`.
- Начиная работу: `start_project(idea_id)` — бриф, общие правила владельца, план MVP, история версий и следующий шаг.
  Работай по плану MVP, не расширяй объём без согласия владельца.
- Описание идеи (`description`) — только суть словами владельца. Стек, модель данных, деплой, API и открытые вопросы — в бриф
  (`update_spec`: `stack`, `data_model`, `deploy`, `open_questions`).
- Версии IdeaHub записывает сам: раз в час читает `CHANGELOG.md` этого репозитория и слитые PR `X.Y.Z: …`.
  Вручную `log_release` / `append_note` после мержа **не нужны**.
- Задачи плана, которые закрывает PR, — строкой в описании PR: `IdeaHub: 12, 13` (номера задач, отдельной строкой).
  После мержа они сами станут сделанными. Чтобы увидеть версию сразу — `sync_releases(idea_id)`.
- Статус идеи: `in_progress` ставится сам с первой версией; `done` — когда MVP готов (`update_idea`).
  `repo_url` идеи — ссылка на этот репозиторий.
- Решения, отложенные мысли и идеи по улучшению — в IdeaHub (`append_note`), а не в коде.

## Первый PR после создания из шаблона (0.1.0)
1. Заменить `PROJECT_NAME` здесь и в `README.md`, заполнить «О проекте».
2. Вписать `idea_id` в `.ideahub`.
3. Каркас проекта под выбранный стек, `.gitignore` под него, `scripts/check.sh` с реальными проверками
   и установка инструментов в `.github/workflows/ci.yml`.
4. Фрагмент `changes/…` с `bump: minor`.
