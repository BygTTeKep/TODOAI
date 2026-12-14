# Источник скилла `landing-page`

Скилл перенесён без изменений из открытого репозитория.

| Параметр | Значение |
| --- | --- |
| Upstream | [boraoztunc/skills](https://github.com/boraoztunc/skills) |
| Каталог | [`landing-page`](https://github.com/boraoztunc/skills/tree/main/landing-page) |
| Ветка | `main` |
| Коммит | [`d827e5cb36e070fd4c185e60b0b2f65485a3404d`](https://github.com/boraoztunc/skills/commit/d827e5cb36e070fd4c185e60b0b2f65485a3404d) |
| Дата коммита | 2026-07-25 |
| Дата установки | 2026-12-14 |
| Лицензия | MIT, Copyright (c) 2026 Meng To — файл [`LICENSE`](./LICENSE) |

## Происхождение

В репозитории `boraoztunc/skills` скилл `landing-page` относится к подборке, перенесённой из [MengTo/Skills](https://github.com/MengTo/Skills) (`agent-skills/web-design/`) под лицензией MIT. Подробности — в `NOTICE-mengto.md` upstream-репозитория.

## Контрольные суммы

Файлы `SKILL.md` и `REFERENCES.md` скопированы из upstream без изменений:

| Файл | SHA-256 |
| --- | --- |
| `SKILL.md` | `6ad9965bc6b8f682340998ddd17c7700f5529ae40603d47c3b4610892c459cad` |
| `REFERENCES.md` | `c9a30602bd550f0db3716a48873660397901bfb498914ed332f6b036f7add57d` |
| `LICENSE` | `b2a071ba22fefd803f4e9d1f5c777dd79c62d191695586a1a73fd4d0ebd051c6` |

## Обновление

```bash
cd home/.agents/skills/landing-page
curl -fsS -O https://raw.githubusercontent.com/boraoztunc/skills/main/landing-page/SKILL.md
curl -fsS -O https://raw.githubusercontent.com/boraoztunc/skills/main/landing-page/REFERENCES.md
sha256sum SKILL.md REFERENCES.md
```

После обновления проверьте diff, обновите контрольные суммы и коммит в этом файле и в [`docs/skills.md`](../../../docs/skills.md). Файлы `SOURCE.md` и `LICENSE` при обновлении не перезаписываются автоматически.
