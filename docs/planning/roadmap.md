# Roadmap

## M0 — Стабильная основа

**Статус:** завершено.

- Зафиксированы Node.js, pnpm, lockfile и CI.
- Ядро отделено от правил и UI.
- Старые engine, server и UI удалены.
- Есть воспроизводимые typecheck, test и build команды.

## M1 — FIDE rules и API

**Статус:** завершено в основной функциональной части.

- Реализованы базовые и специальные ходы FIDE.
- Реализованы шах, мат, пат, материал, повторения и счётчики.
- Есть FEN, serialization, `FideGame`, undo/restart.
- Есть perft 1–4 и regression tests.
- Добавлен FIDE plugin descriptor.

Открытые усиления: дополнительные позиции, дифференциальные тесты и динамическая
загрузка plugins.

## M2 — Переиспользуемый UI

**Статус:** в работе.

- Доска вынесена в `@chess/vue-chess-board`.
- Есть drag-and-drop, темы фигур и promotion dialog.
- `fide-playground` использует доску как внешний пакет.
- PGN/FEN/debug-инструменты остаются в playground как host-функции.

## M3 — PGN и инструменты анализа

**Статус:** в работе.

- Есть отдельный `@chess-kernel/notation-pgn`.
- Есть базовый SAN и PGN parser/exporter.
- Следующий шаг — полный round-trip с `FideGame`, комментарии, NAG и variations.

## M4 — Онлайн-игра

**Статус:** запланировано.

- Сервер-авторитет на базе `FideGame`.
- Комнаты, идентификация игроков, синхронизация и reconnect.
- WebSocket-протокол и серверные тесты.

## M5 — Варианты, AI и производительность

**Статус:** позже.

- Новые rules plugins.
- AI/search.
- Benchmark и оптимизация по измеряемым узким местам.
