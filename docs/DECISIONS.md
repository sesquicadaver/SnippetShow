# Рішення проєкту SnippetShow (D1–D13)

> Мова: **Українська** · [English (DECISIONS.en.md)](DECISIONS.en.md)

Канонічний журнал рішень. D1–D8 — старт Phase 0; D9–D12 — продуктові рішення v0.1 (2026-11-14); **D13** — Обрані / man-gate (2026-11-14). Початкове ТЗ (`TOR_base.md`) **знято з репо** (SS-53); джерело правди для вимог — цей файл + [`LIVING_SPEC.md`](LIVING_SPEC.md). Зміна будь-якого пункту потребує нового запису тут і оцінки впливу.

| # | Питання | Рішення | Обґрунтування |
|---|---------|---------|---------------|
| **D1** | Бренд / ID пакета / шлях БД | **UI-назва:** SnippetShow; **продуктовий підзаголовок:** Linux Command Wiki & Script Builder (title вікна); toolbar показує лише бренд (SS-36d); **шлях БД:** `~/.local/share/linux-cmd-wiki/wiki.db`; **module / binary:** `snippetshow` / `SnippetShow` | Стабільний шлях БД; бренд репо видимий у вікні |
| **D2** | Vanilla JS vs Svelte | **Vanilla JS + мінімальний CSS** (Vite лише як бандлер); Svelte — опційний апгрейд після фази 2 | Менше tooling, швидший cold start, простіша Wails-зв’язка |
| **D3** | Мова UI | **uk + en** (SS-67): словники `frontend/src/i18n/{uk,en}.js` + Go `internal/i18n`; перемикач у toolbar; persist `localStorage` (`snippetshow.uiLocale`). **Default:** збережений вибір → system/UI locale якщо `uk`/`en` → інакше **`uk`**. Системний контент (man/whatis/Section) не перекладається | Аудиторія продукту UA; EN для ширшого доступу; без змішаного chrome |
| **D4** | Ліцензія | **MIT** (`LICENSE`) | Типово для локальних OSS desktop утиліт |
| **D5** | Порожній/застарілий package cache | Режим «Пакети»: порожній стан + підказка оновити кеш (`apt update` / `pacman -Sy` / `dnf makecache`); не падати | UX без вигаданих даних |
| **D6** | Man для невстановлених | **Ні** у MVP: summary з репо + install-команда; man — лише для встановлених (і далі — лише Обрані, D13) | Уникає парсу відсутніх man |
| **D7** | Порядок fallback терміналів | 1) `$TERMINAL` → 2) `x-terminal-emulator` → 3) `gnome-terminal` → 4) `konsole` → 5) `xfce4-terminal` → 6) помилка з діалогом | Явна фінальна помилка |
| **D8** | Версія Wails / Go | **Go ≥ 1.22**; **Wails v2.17.1** підняв `go.mod` до **1.26.0** (вимога модуля) | Канон + фактична вимога останньої стабільної Wails 2.x |
| **D9** | Idle RSS / DoD v0.1 (NFR-01) | **Прийняти** Idle RSS часто > 80 МБ (webkit2gtk) як **відоме обмеження v0.1**; **не** блокувати реліз-тег до ≤80 МБ | Host-dependent floor webview; мітигація RSS — post-MVP (POST-06 wontfix-for-v0.1) |
| **D10** | M11: пакет ≠ команда в режимі «Пакети» | Варіант **«розділення»**: окрема модель `packages` vs `programs` (не лише UX-підказка і не лише фільтр PATH) | Прибирає плутанину каталогу репо vs PATH-бінарники |
| **D11** | POST-01 / зміна шляху БД | **Не планується** до публічного релізу; D1 шлях лишається; **без** міграції для існуючих інсталяцій до того | Стабільність шляху для early adopters |
| **D12** | Dist smoke для тегу v0.1 | Спочатку **лише Ubuntu** (обов’язковий чекліст); Arch/Fedora — після готовності базової системи; **best-effort** нотатки ок і **не** блокують тег | Реалістичний DoD без очікування трьох GUI-середовищ |
| **D13** | Обрані + man-gate (SS-31) | Див. блок нижче | Швидкий first-run (імена) + явний scope man |

## D13 — Обрані / man-gate (затверджено 2026-11-14)

| # | Питання | Рішення |
|---|---------|---------|
| **D13.1** | First-run / «Встановлені» | Лише **назви** PATH-команд; без per-binary PM lookup / whatis на старті |
| **D13.2** | Режими | Radio: **Встановлені** \| **Обрані** \| **Пакети** |
| **D13.3** | Man | Лише для **обраних** (`is_favorite`); при «Обрати» — parse + запис `man_commands` |
| **D13.4** | Клік не-обраної у «Встановлені» | **Без man** — лише картка / дія «Обрати» |
| **D13.5** | Зняття з Обраних | **Purge** `man_commands` + скинути `man_parsed` |
| **D13.6** | «Обрати» на Пакетах | **Ні** — лише PATH / таблиця `programs` |
| **D13.7** | UpdateIndex | Diff імен/версій; man-parse **лише** для favorites (version change / re-favorite) |
| **D13.8** | Категорії PM | Показувати **сирі** Section/Group з пакетного менеджера (не UA-словник-мапінг) |
| **D13.9** | Коли збагачувати category | **У фоні** після списку імен (bulk); також warm bootstrap, якщо categories порожні (SS-52) |
| **D13.10** | «Без man» | Ортогональний **фільтр** (не окремий radio-режим) |
| **D13.11** | Обрані без man | Дозволено: при absent man — попередження в wiki; `man_commands` не вигадувати |

D13.1–D13.11 повністю закривають модель для імплементації (**SS-32 done**).

## UI chrome (після D13; на `main`)

- Section / letter — **custom** `.toolbar-select` (button+listbox), не native `<select>` (SS-45–47).
- Toolbar densify dual-row; без brand subtitle у шапці (SS-36a/d).
- Navigator: колонки Обране + Назва; wiki lead-опис для Обраних (SS-41).
- Єдиний `btn-primary` gold chrome (SS-42); завжди «Базова команда» у wiki (SS-44).

## Примітки середовища

- На Ubuntu 24.04+ для збірки Wails потрібен tag **`webkit2_41`** (пакет `libwebkit2gtk-4.1-dev`). Обгортка: `build/build.sh`.
- Продукт **Linux-only**: каталоги `build/windows/` та `build/darwin/` не тримаємо в репо.
- Ubuntu smoke: `scripts/ubuntu-dist-smoke.sh` + чекліст `build/dist-notes-ubuntu.md`.

## Модель загроз Run / Export (M7 / SAFE-02)

- Wails bindings (`RunCommand`, `RunScript`, `Export*`) довіряють локальному UI-процесу: параметр `confirmed: true` і довільний шлях експорту доступні з DevTools.
- Це **очікувана** модель для single-user desktop ELF (не мережевий сервіс): захист — діалог confirm у штатному UI + safety.Analyze перед стартом; sandbox / RPC auth поза MVP.
- Export у штатному UI йде через `SaveFileDialog` / `OpenFileDialog`; прямі `ExportScriptFile`/`ExportBackup(path)` лишаються для тестів і автоматизації.

## Наслідки D9–D13 для черги

- OPEN Autopilot: черга hotfix порожня (`docs/ROADMAP_FIXES.md`); M11 split / FTS@3k / dist smoke / Vite / staticcheck / SS-30…SS-52 — **done**.
- **D13.1–D13.11** затверджено; імплементація — **SS-32 done**.
- POST-01 / POST-06 не входить у шлях до публічного тегу v0.1.
- Arch/Fedora smoke — після базової готовності (D12).
