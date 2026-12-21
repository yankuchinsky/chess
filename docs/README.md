# Документация проекта

Это главная точка входа в документацию проекта. Здесь описано, где что лежит и откуда брать текущие задачи.

## С чего начать

1. [Emergency](planning/emergency.md) — задачи, которые нужно исправлять прямо сейчас.
2. [Backlog](planning/backlog.md) — обычные задачи.
3. [Roadmap](planning/roadmap.md) — цели и вехи на будущее.
4. [План `rules-fide`](planning/rules-fide-plan.md) — рабочий план реализации FIDE-правил.
5. [Анализ проекта](analysis/2026-12-15-project-audit.md) — подробный разбор состояния и обоснование плана.
6. [План `fide-playground`](planning/fide-playground-plan.md) — план визуального тестового стенда.
7. [Metadata FIDE](planning/fide-metadata.md) — контракт состояния правил FIDE.
8. [План стабилизации](planning/stabilization-plan.md) — проверки перед дальнейшим расширением.
9. [FIDE API](api/fide-api.md) — публичный контракт фасада и правил.
10. [План производительности](planning/performance-plan.md) — отложенные benchmark и оптимизация.
11. [Plugin API](api/plugin-api.md) — границы будущих rules plugins.
12. [PGN plan](planning/pgn-plan.md) — план отдельного пакета PGN/SAN.

Документация публичных пакетов также находится рядом с их кодом: [core](../chess-kernel/README.md),
[rules-fide](../packages/rules-fide/README.md), [notation-pgn](../packages/notation-pgn/README.md)
и [notation-fen](../packages/notation-fen/README.md), [vue-chess-board](../packages/vue-chess-board/README.md).

Архитектурные решения находятся в [decisions/](decisions/README.md).

## Три ветви планирования

| Ветка | Файл | Отвечает на вопрос | Когда использовать |
|---|---|---|---|
| Emergency | [planning/emergency.md](planning/emergency.md) | Что горит прямо сейчас? | Первым делом |
| Backlog | [planning/backlog.md](planning/backlog.md) | Что делаем после этого? | Когда emergency пуст |
| Roadmap | [planning/roadmap.md](planning/roadmap.md) | Куда идём? | Для контекста и приоритетов |

### Emergency — срочные задачи

- Только задачи, которые нужно начать исправлять в ближайшие 1–2 дня.
- Критерии попадания: сломана сборка или тесты, баг блокирует работу, есть риск потери/порчи данных, критическая ошибка правил или безопасности.
- Максимум 3–5 пунктов.
- Формат: одна строка — что сломано. При необходимости можно коротко указать, что считается готовым.
- Это не место для идей на будущее и подробных описаний.
- В нормальном состоянии файл пуст или почти пуст. После исправления пункт удаляется: история остаётся в git.

### Backlog — обычные задачи

- Всё, что не попало в emergency.
- Разделы `Now`, `Next`, `Later`: `Now` — следующие задачи, `Next` — после них, `Later` — запас.
- Формат: `- [ ] <область>: <задача>`.
- Если задача стала срочной — перенеси её в emergency, а не дублируй.
- Если срочность спала — верни задачу в backlog.
- Подробности и обоснование — в [анализе](analysis/2026-12-15-project-audit.md) или в [спецификациях](specs/README.md), а не в строке backlog.

### Roadmap — цели и вехи

- Отвечает на вопрос «куда идём», а не «что делаем сегодня».
- Содержит вехи `M0`, `M1`, ... и критерии их завершения.
- Не является списком задач: мелкие баги и улучшения живут в emergency и backlog.
- Используется, чтобы понимать контекст и проверять, приближает ли задача к цели.

## Откуда брать текущие задачи

1. Открой [emergency](planning/emergency.md). Если там есть незакрытый пункт — бери самый верхний: он важнее всего остального.
2. Если emergency пуст — открой [backlog](planning/backlog.md) и возьми верхнюю задачу из раздела `Now`.
3. Если `Now` пуст — переходи к `Next`, затем к `Later`.
4. Сверься с [roadmap](planning/roadmap.md): он не даёт задачи, но помогает понять цель и приоритет.
5. Если задача крупная или меняет API/архитектуру — заведи спецификацию в [specs](specs/README.md) и поставь ссылку на неё в backlog. Если принимается архитектурное решение — добавь запись в [decisions](decisions/README.md).
6. После выполнения удали пункт из файла планирования (история останется в git), убедись, что тесты проходят, и сделай коммит.

## Жизненный цикл задачи

| Ситуация | Что делать |
|---|---|
| Нашёл новую срочную проблему | Добавить в [emergency](planning/emergency.md) |
| Нашёл обычную задачу | Добавить в [backlog](planning/backlog.md) |
| Задача из backlog стала срочной | Перенести в emergency, не копировать |
| Задача закрыта | Удалить из файла планирования |
| Задача больше не нужна | Удалить или перенести в [архив](archive/README.md) |
| Нужно детальное решение | Описать в [спецификации](specs/README.md) |
| Принято архитектурное решение | Зафиксировать в [decisions](decisions/README.md) |

## Правила

- Одна задача — одно место. Не дублируй её в roadmap, backlog и emergency.
- Emergency — это состояние, а не постоянная категория. Если он всегда заполнен, приоритеты настроены неверно.
- Раз в неделю пересматривай backlog: удаляй устаревшее, поднимай важное, обновляй roadmap после закрытия вехи.
- Старые документы и архив не являются источником задач.

## Карта документации

| Путь | Содержимое |
|---|---|
| [planning/emergency.md](planning/emergency.md) | Срочные задачи |
| [planning/backlog.md](planning/backlog.md) | Обычные задачи |
| [planning/roadmap.md](planning/roadmap.md) | Вехи и цели |
| [analysis/](analysis/) | Аудиты и разборы состояния проекта |
| [specs/](specs/README.md) | Спецификации крупных изменений |
| [decisions/](decisions/README.md) | Архитектурные решения (ADR) |
| [archive/](archive/README.md) | Устаревшие документы для истории |
| [chess-kernel/README.md](../chess-kernel/README.md) | Документация ядра |
| [chess-kernel/src/README.md](../chess-kernel/src/README.md) | Карта исходников ядра |
| [packages/vue-chess-board/README.md](../packages/vue-chess-board/README.md) | Контракт Vue-доски |
| [packages/notation-pgn/README.md](../packages/notation-pgn/README.md) | Контракт PGN/SAN |
| [packages/notation-fen/README.md](../packages/notation-fen/README.md) | Контракт FEN |
