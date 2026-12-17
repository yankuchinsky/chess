# Chess

Проект возрождения шахматного движка. Основная часть — `chess-kernel`.

## Документация

- [Документация проекта](docs/README.md) — карта документации и правила планирования.
- [Emergency](docs/planning/emergency.md) — задачи, которые нужно исправлять прямо сейчас.
- [Backlog](docs/planning/backlog.md) — обычные задачи.
- [Roadmap](docs/planning/roadmap.md) — цели и вехи.
- [Анализ проекта](docs/analysis/2026-12-15-project-audit.md) — подробный разбор состояния.
- [chess-kernel](chess-kernel/README.md) — документация ядра.

## Как брать задачу

1. Открой [emergency](docs/planning/emergency.md). Если там есть незакрытый пункт — бери его.
2. Если emergency пуст — возьми верхнюю задачу из раздела `Now` в [backlog](docs/planning/backlog.md).
3. [Roadmap](docs/planning/roadmap.md) используй только как ориентир по целям, а не как список задач.

## Состав репозитория

- `chess-kernel/` — ядро и правила (основная разработка).
- `docs/` — документация и планирование.
- `packages/` — подключаемые наборы правил.
- `docs/` — документация и планы.
- `fide-playground` — будущий визуальный тестовый стенд.
