# Скиллы проекта

В `home` хранятся скиллы (инструкции-навыки для AI-агентов), которые относятся к проекту и версионируются вместе с ним.

## `landing-page`

| Параметр | Значение |
| --- | --- |
| Назначение | Проектирование и переписывание однопродуктовых лендингов: один оффер → одна аудитория → одно основное действие |
| Что покрывает | Структура страницы, архетипы вёрстки, формулы заголовков, работа с возражениями, SEO/AEO, FAQ, типичные ошибки |
| Расположение | [`home/.agents/skills/landing-page/`](../.agents/skills/landing-page/) |
| Точка входа | [`SKILL.md`](../.agents/skills/landing-page/SKILL.md) |
| Доп. материалы | [`REFERENCES.md`](../.agents/skills/landing-page/REFERENCES.md) — ссылки на первоисточники |
| Источник | [boraoztunc/skills → landing-page](https://github.com/boraoztunc/skills/tree/main/landing-page), коммит `d827e5cb36e070fd4c185e60b0b2f65485a3404d` |
| Лицензия | MIT, Copyright (c) 2026 Meng To (перенесён из [MengTo/Skills](https://github.com/MengTo/Skills)) — [`LICENSE`](../.agents/skills/landing-page/LICENSE) |
| Происхождение и обновление | [`SOURCE.md`](../.agents/skills/landing-page/SOURCE.md) |

### Подключение

- Агенты, читающие `.agents/skills`, находят скилл в `home/.agents/skills/landing-page/` (фронтматтер `name: landing-page`).
- Для Claude Code создан относительный симлинк `home/.claude/skills/landing-page → ../../.agents/skills/landing-page`; скилл доступен как `/landing-page`.
- Файлы `SKILL.md` и `REFERENCES.md` не редактируются вручную: обновление выполняется из upstream по инструкции в `SOURCE.md`.

### Когда использовать

- Нужна отдельная промо-страница с одним предложением и одним целевым действием.
- Нужно переписать или проверить структуру существующего лендинга: первый экран, выгоды, шаги, FAQ, призывы к действию, индексация.
- С помощью этого скилла спроектирован лендинг проекта на `/` (см. [landing.md](./landing.md)). Рабочее приложение на `/app` — не лендинг, поэтому к его интерфейсу скилл не применяется.
