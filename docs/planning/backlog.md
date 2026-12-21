# Backlog

Обычные задачи проекта. Срочные проблемы находятся в [emergency](emergency.md).

## Now

- [ ] `pgn`: связать parser/exporter с полным `FideGame` round-trip и добавить SAN regression cases.
- [ ] `vue-chess-board`: добавить SVG/image piece themes поверх текущего theme contract.

## Next

- [ ] `playground`: добавить smoke-тест рендера и regression-проверки основных сценариев.
- [ ] `playground`: разделить `App.vue` на toolbar, game layout и отдельные UI-панели.
- [ ] `playground`: вынести PGN orchestration из `useFideGame` в отдельный adapter/composable.
- [ ] `playground`: предоставить UI через computed facade вместо прямого доступа к `FideGame`.
- [ ] `vue-chess-board`: удалить неиспользуемые props/events и стабилизировать публичный контракт.
- [ ] `vue-chess-board`: при необходимости вынести orchestration promotion dialog из доски.
- [ ] `vue-chess-board`: оптимизировать повторные вычисления `pieceAt` при построении клеток.
- [ ] `playground`: добавить lifecycle cleanup для глобальных keyboard listeners.
- [ ] `network`: спроектировать сервер-авторитет, комнаты, WebSocket-протокол и reconnect.
- [ ] `rules-fide`: закрыть расширенные тесты симметричных позиций, миттельшпиля и согласованности `generateMoves/resolveMove`.
- [ ] `plugin`: подготовить безопасную динамическую загрузку rules plugins.
- [ ] `movement`: оценить вынос универсальных movement patterns из FIDE ruleset.

## Later

- [ ] `variants`: добавить следующий rules plugin после FIDE.
- [ ] `ai`: добавить поиск и оценку позиции после стабилизации API.
- [ ] `performance`: выполнить отдельный baseline и профилирование по [плану производительности](performance-plan.md).
