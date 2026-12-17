# Chess

Модульный проект для шахматных правил и игровых приложений. Ядро отделено от
конкретного rules plugin.

## Документация

- [Документация проекта](docs/README.md) — карта документации и правила планирования.
- [Emergency](docs/planning/emergency.md) — задачи, которые нужно исправлять прямо сейчас.
- [Backlog](docs/planning/backlog.md) — обычные задачи.
- [Roadmap](docs/planning/roadmap.md) — цели и вехи.
- [Анализ проекта](docs/analysis/2026-12-15-project-audit.md) — подробный разбор состояния.
- [chess-kernel](chess-kernel/README.md) — документация абстрактного ядра.
- [FIDE API](docs/api/fide-api.md) — фасад и FIDE ruleset.
- [Plugin API](docs/api/plugin-api.md) — границы будущих вариантов правил.

## Как брать задачу

1. Открой [emergency](docs/planning/emergency.md). Если там есть незакрытый пункт — бери его.
2. Если emergency пуст — возьми верхнюю задачу из раздела `Now` в [backlog](docs/planning/backlog.md).
3. [Roadmap](docs/planning/roadmap.md) используй только как ориентир по целям, а не как список задач.

## Состав репозитория

- `chess-kernel/` — абстрактное ядро без шахматных правил.
- `docs/` — документация и планирование.
- `packages/rules-fide/` — FIDE rules plugin и facade `FideGame`.
- `apps/fide-playground/` — визуальный playground для FIDE.
